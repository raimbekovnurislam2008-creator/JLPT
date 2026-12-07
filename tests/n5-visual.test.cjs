"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
vm.runInNewContext(read("js/n5-visual.js"),{window});const api=window.n5QuestVisual;
test("40 visual associations in four themes belong to real vocabulary, with unique words and translated examples",()=>{
 assert.equal(api.bank.length,40);assert.equal(new Set(api.bank.map(w=>w.jp)).size,40);
 const corpus=read("js/app.js")+read("js/n5-vocab-expansion.js");
 for(const w of api.bank){assert.ok(corpus.includes('["'+w.jp+'",'),w.jp);assert.ok(w.example.includes(w.jp)||w.jp==="電話",w.jp);assert.ok(w.kana&&w.icon&&w.exampleRu&&w.exampleEn);}
 for(const t of api.topics)assert.equal(api.cards(t).length,10);
});
test("image quiz offers four unique Japanese choices, including exactly one correct key",()=>{
 for(const t of api.topics){const qs=api.questions(t,()=>.42);assert.equal(qs.length,10);
 for(const q of qs){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.equal(q.options.filter(x=>x===q.word.jp).length,1);}}
 assert.equal(api.questions("unknown").length,0);
});
test("examples are localized and only added after SRS reveal, with audio and offline assets",()=>{
 const r=api.exampleHtml("水","ru"),en=api.exampleHtml("水","en"),ja=api.exampleHtml("水","ja");
 assert.match(r,/Пью воду/);assert.match(en,/I drink water/);assert.doesNotMatch(ja,/I drink water|Пью воду/);assert.match(r,/data-visual-speak="水"/);assert.equal(api.exampleHtml("unknown","ru"),"");
 const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js");
 assert.match(app,/s\.revealed\?\x60<div class="flash-meaning"[\s\S]*?n5QuestVisual\?\.exampleHtml/);
 assert.match(app,/n5QuestVisual\?\.mountLesson/);assert.ok(sw.includes('"./js/n5-visual.js"'));assert.match(html,/id="n5VisualSection" hidden/);
});
