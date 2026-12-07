"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
for(const f of ["n5-dictionary","n5-srs"])vm.runInNewContext(read("js/"+f+".js"),{window});
const api=window.n5QuestDictionary,srs=window.n5QuestSRS;
const bank=api.index([{id:"猫",kind:"vocab",jp:"猫",reading:"ねこ",ru:"кошка",en:"cat"},{id:"学校",kind:"vocab",jp:"学校",reading:"がっこう",ru:"школа",en:"school"},{id:"コーヒー",kind:"vocab",jp:"コーヒー",reading:"コーヒー",ru:"кофе",en:"coffee"},{id:"kanji:学",kind:"kanji",jp:"学",reading:"がく / まなぶ",ru:"учиться",en:"study"}]);
test("dictionary searches Japanese scripts, common romaji, English and Russian",()=>{
 for(const q of ["猫","ねこ","ネコ","neko","кошка","cat"])assert.equal(api.search(bank,q)[0].id,"猫",q);
 for(const q of ["gakkou","gakko","gakkō","がっこう","学校","школа"])assert.equal(api.search(bank,q)[0].id,"学校",q);
 assert.equal(api.search(bank,"ｺｰﾋｰ")[0].id,"コーヒー");assert.equal(api.search(bank,"koohii")[0].id,"コーヒー");
 assert.equal(api.search(bank,"manabu","kanji")[0].id,"kanji:学");assert.equal(api.search(bank,"xyz").length,0);
});
test("favorite, note and pin share stable IDs, deletion survives merge",()=>{
 const p={xp:20,reviewCards:{猫:{dueAt:123}}};
 assert.equal(api.update(p,"猫",{favorite:true,pinned:true,note:"a".repeat(400)},1),true);const old=api.clean(p.dictionaryPrefs);
 assert.equal(old["猫"].note.length,300);assert.equal(api.search(bank,"","all",old,true).length,1);
 api.update(p,"猫",{favorite:false,pinned:false,note:""},2);const merged=api.merge(old,p.dictionaryPrefs);
 assert.equal(merged["猫"].favorite,false);assert.equal(merged["猫"].note,"");assert.equal(merged["猫"].pinned,false);
 assert.equal(p.reviewCards["猫"].dueAt,123);assert.equal(p.xp,20);assert.equal(api.update(p,"__proto__",{favorite:true}),false);
});
test("pinned new cards never bypass due reviews or daily new budget",()=>{
 const deck=Array.from({length:15},(_,i)=>({id:"w"+i,kind:"vocab"})),now=Date.now(),cards={w0:{dueAt:now-1},w1:{dueAt:now+10000}},prefs={w14:{pinned:true},w1:{pinned:true}};
 const q=srs.queue(deck,cards,"all",now,2,prefs);assert.equal(q.cards[0].id,"w0");assert.equal(q.cards[1].id,"w14");assert.equal(q.fresh,2);assert.ok(!q.cards.some(w=>w.id==="w1"));
 assert.equal(srs.queue(deck,cards,"all",now,0,prefs).cards.length,1);
});
test("dictionary scripts, UI, SRS and preference merge are wired offline",()=>{
 const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js"),cloud=read("js/cloud-sync.js");
 assert.match(app,/state\.dictionaryPrefs\)/);assert.match(cloud,/merged\.dictionaryPrefs/);
 for(const f of ["n5-dictionary","n5-dictionary-ui"])assert.ok(sw.includes('"./js/'+f+'.js"'));
 for(const id of ["n5DictionarySection","n5DictionarySearch","n5DictionaryResults"])assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1);
});
