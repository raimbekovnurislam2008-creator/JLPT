"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const lock=require("../data/kana-audio-lock.json"),js=read("www/js/n5-kana-audio.js");
test("104 pinned recordings cover all 208 taught kana and both scripts share each sound",()=>{
 const window={};vm.runInNewContext(js,{window});const files=window.n5QuestKanaAudio.files;
 assert.equal(lock.records.length,104);assert.equal(Object.keys(files).length,208);
 for(const r of lock.records){assert.equal(files[r.hiragana],r.path);assert.equal(files[r.katakana],r.path);assert.match(r.sha,/^[a-f0-9]{40}$/);assert.ok(r.size>0);}
 assert.match(read("www/assets/kana/NOTICE.txt"),/CC BY 4.0/);
 const source=read("www/js/stage7-learning.js"),pairs=[...source.matchAll(/\["([ぁ-ゖ]+)","[a-z]+"\]/g)].map(m=>m[1]);
 for(const glyph of new Set(pairs))assert.ok(files[glyph],glyph);
});
test("local recording plays first; failed playback falls back once; stale failure never interrupts later audio",async()=>{
 const clips=[],fallbacks=[],window={};
 class Audio{constructor(url){this.url=url;this.listeners={};clips.push(this);}addEventListener(k,fn){this.listeners[k]=fn;}play(){return Promise.resolve();}pause(){this.paused=true;}}
 vm.runInNewContext(js,{window,Audio});const a=window.n5QuestKanaAudio;
 a.play("あ",()=>fallbacks.push("a"));assert.equal(clips[0].url,"assets/kana/seion/a.mp3");assert.equal(fallbacks.length,0);
 a.play("カ",()=>fallbacks.push("ka"));assert.equal(clips[0].paused,true);clips[0].listeners.error();assert.equal(fallbacks.length,0);
 clips[1].listeners.error();clips[1].listeners.error();assert.deepEqual(fallbacks,["ka"]);
 a.play("ん",()=>fallbacks.push("n"));a.stop();clips[2].listeners.error();assert.deepEqual(fallbacks,["ka"]);
});
test("build workflows prepare verified audio before tests and shipped clips match pinned Git blob hashes",()=>{
 for(const workflow of ["android-beta-release.yml","android-debug.yml","google-play-aab.yml","security-scan.yml"]){const w=read(".github/workflows/"+workflow);assert.ok(w.indexOf("npm run audio:prepare")>=0&&w.indexOf("npm run audio:prepare")<w.indexOf("npm test"),workflow);}
 const exists=lock.records.map(r=>fs.existsSync(path.join(root,"www/assets/kana",r.path)));
 // Local source-only test runs are allowed; CI prepares the complete dataset first.
 if(process.env.CI||exists.some(Boolean)){assert.ok(exists.every(Boolean),"All 104 MP3s must be packaged");for(const r of lock.records){const b=fs.readFileSync(path.join(root,"www/assets/kana",r.path));assert.equal(b.length,r.size);assert.equal(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),r.sha);}}
});
