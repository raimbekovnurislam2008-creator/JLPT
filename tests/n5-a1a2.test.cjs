"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
for(const f of ["n5-a1a2-data","n5-a1a2"])vm.runInNewContext(read("js/"+f+".js"),{window});
test("independent A1 and both A2 stages each have nine topics, twelve exercises and valid choices",()=>{
 const {levels,rows}=window.n5QuestA1A2Data;assert.equal(levels.length,3);assert.equal(rows.length,36);assert.equal(new Set(rows.map(r=>r.id)).size,36);
 for(const l of levels){assert.equal(rows.filter(r=>r.level===l.id).length,12);assert.equal(new Set(rows.filter(r=>r.level===l.id).map(r=>r.topic)).size,9);assert.match(window.n5QuestA1A2.official(l,"a"),/^https:\/\/www\.marugoto\.jpf\.go\.jp\/en\/download\//);}
 for(const r of rows){assert.equal(r.options.length,3);assert.equal(new Set(r.options).size,3);assert.ok(r.options[r.correct]);assert.ok(r.text&&r.question&&r.title.ru&&r.title.en&&r.title.ja);}
});
test("progress only accepts known topic IDs and recording status needs exact local sentence",()=>{
 const api=window.n5QuestA1A2,r=window.n5QuestA1A2Data.rows[0];
 assert.deepEqual(Array.from(api.validProgress([r.id,r.id,"other"])),[r.id]);
 assert.equal(api.native(r),false);window.n5QuestRecordedIndex={sentences:{[r.text]:"clip"}};window.n5QuestRecordedAudio={lookup:()=>null};assert.equal(api.native(r),false);window.n5QuestRecordedAudio.lookup=()=>"clip";assert.equal(api.native(r),true);
});
test("no Marugoto media redistribution or synthetic fallback; offline original course assets",()=>{
 const html=read("index.html"),sw=read("sw.js"),js=read("js/n5-a1a2.js");
 assert.match(html,/id="n5A1A2"/);assert.match(js,/speakRecorded/);assert.doesNotMatch(js,/\.speak\(|new Audio\(/);
 for(const f of ["js/n5-a1a2-data.js","js/n5-a1a2.js","css/n5-a1a2.css"])assert.ok(sw.includes('"./'+f+'"'));
 assert.match(fs.readFileSync(path.join(root,"../scripts/prepare-extra-audio.py"),"utf8"),/a1a2RecordedTasks/);
});
