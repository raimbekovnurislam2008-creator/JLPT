"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const {extract,select,pairKey}=require("../scripts/prepare-recorded-audio.cjs");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const sha="a".repeat(40),other="b".repeat(40);
test("match exact spelling AND reading; bare ambiguous kanji has no automatic recording",()=>{
 const targets=extract(['[["生","せい / なま","жизнь"],["学校","がっこう · gakkou","школа"],["駅","えき","станция"]]']);
 const file=(word,reading,h=sha)=>({type:"blob",path:"lib/mp3/"+word+"【"+reading+"】.mp3",sha:h,size:1000});
 const result=select([file("生","せい"),file("生","なま",other),file("学校","がっこう"),file("駅","いき"),file("別","べつ")],targets);
 assert.equal(result.pairs[pairKey("生","せい")],sha+".mp3");
 assert.equal(result.pairs[pairKey("生","ナマ")],other+".mp3");
 assert.equal(result.plain["生"],undefined);
 assert.equal(result.plain["学校"],sha+".mp3");
 assert.equal(result.plain["駅"],undefined);
 assert.equal(result.plain["別"],undefined);
});
test("local playback is exact, cancellable and waits for actual completion",async()=>{
 const clips=[],window={n5QuestRecordedIndex:{plain:{"学校":sha+".mp3"},pairs:{"生|せい":other+".mp3"},sentences:{}}};
 class Audio{constructor(url){this.url=url;this.listeners={};clips.push(this);}addEventListener(e,f){this.listeners[e]=f;}play(){return Promise.resolve();}pause(){this.paused=true;}}
 vm.runInNewContext(read("www/js/n5-recorded-audio.js"),{window,Audio,setTimeout,clearTimeout});
 const a=window.n5QuestRecordedAudio;
 assert.equal(a.lookup("生"),null);assert.equal(a.lookup("生","せい"),other+".mp3");assert.equal(a.lookup("生","なま"),null);
 assert.equal(a.play("存在しない"),null);
 const p=a.play("学校",.8);assert.equal(clips[0].url,"assets/recorded/"+sha+".mp3");assert.equal(clips[0].playbackRate,.8);
 const q=a.play("生",1,"せい");assert.equal(await p,"canceled");assert.equal(clips[0].paused,true);
 clips[0].listeners.error();clips[1].listeners.ended();assert.equal(await q,"ended");
 const r=a.play("学校");clips[2].listeners.error();assert.equal(await r,"error");
});
test("recorded-only new listening questions are not shown without real local media",()=>{
 const window={n5QuestRecordedAudio:{lookup:()=>null}};
 vm.runInNewContext(read("www/js/n5-native-listening.js"),{window});assert.equal(window.n5QuestNativeListening.listening.length,0);
 window.n5QuestRecordedAudio.lookup=t=>t==="今日は雨です。"?"clip":null;
 vm.runInNewContext(read("www/js/n5-native-listening.js"),{window});
 const rows=window.n5QuestNativeListening.listening;assert.equal(rows.length,1);assert.equal(rows[0].opts[rows[0].correct],"雨");assert.equal(rows[0].recorded,true);
});
test("generated media hashes, safe index and attribution agree",()=>{
 const dir=path.join(root,"www/assets/recorded"),manifestPath=path.join(dir,"manifest.json");
 if(!fs.existsSync(manifestPath)){assert.ok(!process.env.CI,"CI must generate the word pack");return;}
 const m=JSON.parse(fs.readFileSync(manifestPath,"utf8")),window={};
 vm.runInNewContext(read("www/js/n5-recorded-index.js"),{window});
 const records=[...m.recordings,...(m.sentenceSource?.records||[])];
 assert.ok(m.recordings.length>=50);
 const map=new Map(records.map(r=>[r.file,r]));
 for(const index of Object.values(window.n5QuestRecordedIndex))for(const file of Object.values(index))assert.ok(map.has(file),file);
 for(const r of map.values()){
  assert.match(r.file,/^[a-f0-9]{40,64}\.mp3$/);
  const bytes=fs.readFileSync(path.join(dir,r.file));assert.equal(bytes.length,r.size);
  assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),r.sha256);
 }
 assert.match(fs.readFileSync(path.join(dir,"NOTICE.txt"),"utf8"),/Tofugu and WaniKani/);
 if(process.env.N5_REQUIRE_SENTENCE_AUDIO==="1"){
  assert.ok(m.sentenceSource?.records.length>0,"No authentic sentence recordings");
  assert.ok(m.coverage.newListeningTasks>0,"No newly playable listening exercise");
  for(const r of m.sentenceSource.records){if(r.source==="TUFS Open Language Resources"){assert.equal(r.license,"https://creativecommons.org/licenses/by/4.0/");assert.match(r.sourceUrl,/^https:\/\/www\.tufs\.ac\.jp\//);assert.ok(r.aliases.length);}else assert.equal(r.nativeLevel,"self-reported");assert.match(r.license,/^https:\/\/creativecommons\.org\//);assert.ok(r.speaker&&r.audioId);}
 }
});
