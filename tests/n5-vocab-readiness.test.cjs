"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const vocabSource=read("js/n5-vocab-expansion.js"),readinessSource=read("js/n5-readiness.js");
const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js");
function getVocab(){const ctx={window:{}};vm.runInNewContext(vocabSource,ctx);return ctx.window.n5QuestVocabExpansion;}
function getReadiness(stats={}){
 const nodes=new Map(),events={};
 const rows={innerHTML:"",querySelectorAll:()=>[]};
 const language={value:"ru",addEventListener:(type,fn)=>{events[type]=fn}};
 const doc={querySelector:s=>{
  if(s==="#language")return language;if(s==="#n5ReadinessRows")return rows;
  if(!nodes.has(s))nodes.set(s,{textContent:""});return nodes.get(s);
 }};
 const state={skillStats:stats};
 const context={window:{renderStats(){},addEventListener(){}},document:doc,state};
 vm.runInNewContext(readinessSource,context,{filename:"n5-readiness.js"});
 return {api:context.window.n5QuestReadiness,window:context.window,nodes,rows,language,events,state};
}
test("supplemental N5 vocabulary contains 146 complete original word cards across 12 groups",()=>{
 const v=getVocab();
 assert.equal(v.words.length,146);
 assert.equal(v.sections.length,12);
 assert.equal(v.sections.reduce((n,s)=>n+s.count,0),v.words.length);
 assert.equal(new Set(v.words.map(w=>w[0])).size,v.words.length);
 for(const entry of v.words){
  assert.equal(entry.length,4);
  for(const field of entry)assert.ok(typeof field==="string"&&field.trim().length>0);
  assert.deepEqual(JSON.parse(JSON.stringify(v.gloss[entry[0]])),[entry[3],entry[0]]);
 }
});
test("vocabulary enters existing quiz and SRS pools with stable localStorage and lesson IDs",()=>{
 assert.match(app,/n5QuestVocabExpansion\?\.words/);
 assert.match(app,/previouslyKnownWords\.has\(word\[0\]\)/);
 assert.match(app,/extraVocab\.push\(\[word\[0\],word\[1\],word\[2\]\]\)/);
 assert.match(app,/n5QuestVocabExpansion\?\.gloss\?\.\[jp\]/);
 assert.match(app,/questions\.vocab=questions\.vocab\.concat\(makeMeaningQuestions\(extraVocab\)\)/);
 assert.match(app,/function reviewWords\(\)\{const all=\[\.\.\.lessons\.flatMap\(l=>l\.words\),\.\.\.extraVocab\]/);
 assert.doesNotMatch(vocabSource,/localStorage|Supabase|fetch\s*\(/);
});
test("diagnostics require both minimum sample and accuracy instead of invented readiness",()=>{
 const {api}=getReadiness();
 const data=api.derive({vocab:{total:8,correct:8},kanji:{total:20,correct:16},
  grammar:{total:20,correct:15},reading:{total:0,correct:0},listening:{total:21,correct:22}});
 assert.equal(data.total,5);
 assert.equal(data.met,2,"kanji 16/20 and clamped listening 21/21 meet practice target");
 assert.equal(data.assessed,3);
 const by=Object.fromEntries(data.rows.map(r=>[r.key,r]));
 assert.equal(by.vocab.met,false,"8/8 is not sufficient evidence");
 assert.equal(by.vocab.remaining,12);
 assert.equal(by.grammar.pct,75);
 assert.equal(by.reading.pct,null);
 assert.equal(by.listening.correct,21);
 assert.equal(api.MIN_ANSWERS,20);assert.equal(api.TARGET_PERCENT,80);
});
test("readiness UI is based on actual current stats, changes language, and responds to saves",()=>{
 const h=getReadiness({grammar:{total:20,correct:17}});
 assert.equal(h.nodes.get("#n5ReadinessCount").textContent,"1 / 5");
 assert.equal((h.rows.innerHTML.match(/data-readiness-skill=/g)||[]).length,5);
 assert.ok(h.rows.innerHTML.includes("Грамматика"));
 assert.ok(h.rows.innerHTML.includes("Нет ответов"),"unattempted skills must show an honest empty state");
 assert.ok(h.nodes.get("#n5ReadinessNote").textContent.includes("не"));
 h.language.value="en";h.events.change();
 assert.ok(h.rows.innerHTML.includes("Grammar"));
 assert.ok(h.nodes.get("#n5ReadinessIntro").textContent.includes("not a prediction"));
 h.state.skillStats.reading={total:20,correct:18};
 h.window.renderStats();
 assert.equal(h.nodes.get("#n5ReadinessCount").textContent,"2 / 5");
 h.language.value="ja";h.events.change();
 assert.ok(h.rows.innerHTML.includes("読解"));
});
test("readiness panel is accessible and all additions are cached offline after v47",()=>{
 for(const id of ["n5ReadinessHeading","n5ReadinessRows","n5ReadinessCount","n5ReadinessNote"])
   assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.ok(html.indexOf('src="js/n5-vocab-expansion.js"')<html.indexOf('src="js/app.js"'));
 assert.ok(html.indexOf('src="js/n5-readiness.js"')>html.indexOf('src="js/study-pages.js"'));
 assert.ok(html.includes('href="css/n5-readiness.css"'));
 for(const path of ["js/n5-vocab-expansion.js","js/n5-readiness.js","css/n5-readiness.css"])
  assert.ok(sw.includes('"./'+path+'"'),path+" must precache");
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 const css=read("css/n5-readiness.css");
 assert.ok(css.includes('html[data-theme="dark"]'));
 assert.ok(css.includes("@media(max-width:390px)"));
 assert.ok(css.includes(":focus-visible"));
 assert.ok(html.includes('aria-labelledby="n5ReadinessHeading"'));
});
