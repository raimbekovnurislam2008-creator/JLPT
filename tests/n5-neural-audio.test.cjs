"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),{collect}=require("../scripts/neural-audio-plan.cjs");
test("neural plan is deterministic and covers production vocabulary, readings and actual listening turns",()=>{
 const a=collect(),b=collect();assert.deepEqual(a,b);assert.ok(a.stats.vocab>=300);assert.ok(a.stats.kanji>=100);assert.ok(a.stats.listening>=100);assert.ok(a.stats.dialogue>=40);
 assert.equal(new Set(a.entries.map(x=>x[0])).size,a.entries.length);
 assert.equal(new Set(a.files.map(x=>x.id)).size,a.files.length);assert.ok(a.files.every(x=>x.text.length<=500&&/^[a-f0-9]{64}$/.test(x.id)));
 assert.ok(a.files.some(x=>x.voice===2));assert.ok(a.files.some(x=>x.voice===3));
 console.log("NEURAL_PLAN "+JSON.stringify({clips:a.files.length,keys:a.entries.length,stats:a.stats}));
});
test("playback selects exact role and reading, cancels superseded audio and falls back on missing file",async()=>{
 const plan=collect(),clips=[],window={n5QuestNeuralAudioIndex:plan.entries};
 class Audio{constructor(src){this.src=src;this.listeners={};clips.push(this);}play(){return Promise.resolve();}pause(){this.paused=true;}addEventListener(k,fn){this.listeners[k]=fn;}}
 vm.runInNewContext(read("www/js/n5-neural-audio.js"),{window,Audio});const a=window.n5QuestNeuralAudio;
 const [key,id]=plan.entries[0];assert.equal(a.find(...JSON.parse(key)),id);assert.equal(a.find("unknown", "", ""),null);
 const first=a.play(id,.8);assert.equal(clips[0].playbackRate,.8);const second=a.play(id);assert.equal(await first,false);clips[1].listeners.ended();assert.equal(await second,true);
 const third=a.play(id);clips[2].listeners.error();assert.equal(await third,null);
});
test("release packages neural audio and all planned clips are present in full build",()=>{
 const plan=collect(),html=read("www/index.html"),voice=read("www/js/japanese-voice.js"),release=read(".github/workflows/android-beta-release.yml");
 assert.ok(html.indexOf('src="js/n5-neural-audio.js"')<html.indexOf('src="js/japanese-voice.js"'));assert.match(voice,/await neural.play/);assert.match(read("www/js/n5-listening-dialogue.js"),/turn.text,speed,"",turn.speaker/);
 assert.match(release,/bash scripts\/prepare-neural-audio.sh/);assert.match(read("www/assets/neural-audio/NOTICE.txt"),/VOICEVOX:四国めたん/);
 if(process.env.N5_VERIFY_NEURAL==="1"){
 const window={};vm.runInNewContext(read("www/js/n5-neural-audio-index.js"),{window});
 assert.equal(window.n5QuestNeuralAudioIndex.length,plan.entries.length);
 for(const r of plan.files){const f=path.join(root,"www/assets/neural-audio",r.id+".mp3");assert.ok(fs.statSync(f).size>100,f);}
 }
});
