"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
vm.runInNewContext(read("js/n5-conversation-data.js"),{window});const api=window.n5QuestConversations;
test("eight scenarios include 24 Japanese turns with valid options and trilingual explanations",()=>{
 assert.equal(api.scenes.length,8);assert.equal(new Set(api.scenes.map(s=>s.id)).size,8);
 let total=0;for(const s of api.scenes){assert.equal(s.turns.length,3);assert.ok(s.ru&&s.en&&s.ja&&s.role);for(const t of s.turns){total++;assert.equal(new Set(t.options).size,3);assert.equal(t.options.filter(o=>o===t.correct).length,1);assert.ok(t.prompt&&t.explain.ru&&t.explain.en&&t.explain.ja);}}
 assert.equal(total,24);
});
test("conversation cannot skip, answer twice or record incomplete work; wrong answers count once",()=>{
 const p={},s=api.start("shop","listen",()=>.42);
 assert.equal(api.next(s),false);assert.equal(api.record(p,s),false);assert.equal(api.answer(s,"invalid"),false);
 const t=s.items[0];assert.equal(api.answer(s,t.options.find(x=>x!==t.correct)),true);assert.equal(api.answer(s,t.correct),false);assert.equal(api.next(s),true);
 for(let i=1;i<3;i++){assert.equal(api.answer(s,s.items[i].correct),true);assert.equal(api.next(s),true);}
 assert.equal(api.score(s),2);assert.equal(api.record(p,s),true);assert.equal(p.dialogueBest.shop,2);assert.equal(api.next(s),false);
});
test("completed best scores merge across modes and devices without reducing previous result",()=>{
 const progress={dialogueBest:{shop:3,station:2},xp:50},s=api.start("shop","read");
 for(let i=0;i<3;i++){api.answer(s,s.items[i].options.find(x=>x!==s.items[i].correct));api.next(s);}
 api.record(progress,s);assert.equal(progress.dialogueBest.shop,3);assert.equal(progress.xp,50);
 assert.deepEqual({...api.mergeBest(progress.dialogueBest,{shop:1,clinic:3,station:9,unknown:3})},{shop:3,station:2,clinic:3});
 assert.equal(api.start("fake"),null);
});
test("conversation UI includes audio, optional text hint, cloud merge and offline scripts",()=>{
 const html=read("index.html"),sw=read("sw.js"),ui=read("js/n5-conversation-ui.js"),cloud=read("js/cloud-sync.js");
 for(const id of ["n5ConversationOpen","n5ConversationSection","n5ConversationBody"])assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1);
 for(const f of ["n5-conversation-data","n5-conversation-ui"])assert.ok(sw.includes('"./js/'+f+'.js"'));
 assert.ok(html.indexOf('src="js/n5-conversation-data.js"')<html.indexOf('src="js/n5-conversation-ui.js"'));
 assert.match(ui,/speak\(current.prompt\)/);assert.match(ui,/session.mode==="read"\|\|hint\|\|answered/);assert.match(cloud,/merged.dialogueBest/);
});
