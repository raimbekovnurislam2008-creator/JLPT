"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"..","www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const source=read("js/n5-mastery-bank.js"),app=read("js/app.js"),html=read("index.html"),sw=read("sw.js");
function bank(){const context={window:{}};vm.runInNewContext(source,context,{filename:"n5-mastery-bank.js"});return context.window.n5QuestMastery;}
test("100 new original questions cover the five N5 exam skills",()=>{
 const p=bank();
 assert.deepEqual(JSON.parse(JSON.stringify(p.counts)),{grammar:40,reading:20,listening:20,vocab:10,kanji:10});
 const total=Object.values(p.counts).reduce((a,b)=>a+b,0);
 assert.equal(total,100);
 for(const name of ["grammar","vocab","kanji"]){
  const questions=p[name];
  assert.equal(new Set(questions.map(q=>q[0])).size,questions.length,"no repeated prompts in "+name);
  for(const q of questions){
   assert.equal(q[2].length,4,name);
   assert.equal(new Set(q[2]).size,4,"unique options "+q[0]);
   assert.equal(q[2][q[3]],q[1],"correct choice "+q[0]);
   assert.equal(q[6].section,name);
   for(const lang of ["ru","en","ja"])assert.ok(q[7][lang].length>8,"explanation in "+lang);
  }
 }
});
test("reading passages and listening scripts have distinct answers and full explanations",()=>{
 const p=bank();
 for(const kind of ["reading","listening"]){
  const qbank=p[kind];
  assert.equal(new Set(qbank.map(q=>q.q)).size,qbank.length,kind+" question prompts");
  for(const q of qbank){
   assert.equal(q.opts.length,4);
   assert.equal(new Set(q.opts).size,4,q.q);
   assert.equal(q.correct,0);
   assert.ok(q.explain.length>=8,"explanation must be present");
   for(const lang of ["ru","en","ja"])assert.ok(q.explainI18n[lang].length>=5,q.q+" "+lang);
   if(kind==="reading"){
    assert.ok(q.passage.length>34,"reading needs context");
    assert.ok(q.translation.length>30,"translation after answer");
    assert.ok(q.opts[q.correct].length>=2,"readable Japanese answer");
   }else{
    assert.ok(q.audio.length>=14,"even short dialogue must contain spoken context");
    assert.equal(typeof q.passage,"undefined","audio questions are not shown as reading texts");
   }
  }
 }
});
test("each of 20 lessons receives two original grammar exercises without unlocking or overwriting state",()=>{
 const p=bank();
 for(let id=1;id<=20;id++){
  const entries=p.lessonPractice(id);
  assert.equal(entries.length,2,"lesson "+id);
  for(const q of entries)assert.equal(q[6].section,"grammar");
 }
 assert.equal(p.lessonPractice(0).length,0);
 assert.equal(p.lessonPractice(21).length,0);
 assert.doesNotMatch(source,/localStorage\.|n5quest-update-dismissed|state\.done\s*=/);
});
test("short sessions include randomized pools and five balanced mixed skills",()=>{
 const p=bank();
 const begin=app.indexOf("function readingPracticeQuestions(){");
 const end=app.indexOf("function startQuiz(type){",begin);
 assert.ok(begin>=0&&end>begin,"actual quiz generator must be present");
 const ctx={window:{},questions:{vocab:p.vocab,kanji:p.kanji,grammar:p.grammar,mixed:[]},
   readingSets:p.reading,listeningSets:p.listening,currentLang:()=>"ru",
   shuffledQuizArray:arr=>[...arr].reverse()};
 vm.createContext(ctx);vm.runInContext(app.slice(begin,end),ctx);
 const call=skill=>vm.runInContext('makeSkillQuestions("'+skill+'")',ctx);
 assert.equal(call("grammar").length,20);
 assert.equal(call("kanji").length,10);
 assert.equal(call("reading").length,12);
 assert.equal(call("listening").length,12);
 const mixed=call("mixed");
 assert.equal(mixed.length,20);
 const counts={};
 for(const q of mixed){assert.equal(q[2][q[3]],q[1]);counts[q[6].section]=(counts[q[6].section]||0)+1;}
 for(const skill of ["vocab","kanji","grammar","reading","listening"])assert.equal(counts[skill],4,skill);
 assert.match(app,/window\.n5QuestMastery\?\.lessonPractice\(lesson\.id\)/);
 assert.match(app,/questions\.grammar\.push\(\.\.\.masteryBank\.grammar\)/);
});
test("new learning bank is loaded before app and cached offline without changing learner data",()=>{
 const n5=html.indexOf('src="js/n5-mastery-bank.js"'),core=html.indexOf('src="js/app.js"');
 assert.ok(n5>0&&n5<core);
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 assert.ok(sw.includes('"./js/n5-mastery-bank.js"'));
 assert.match(app,/q\[7\]\?\.\[currentLang\(\)\]/);
 assert.doesNotMatch(source,/https?:\/\//);
});
