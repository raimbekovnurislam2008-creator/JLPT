"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),lock=require("../data/word-audio-lock.json");
function harness(Audio){const window={},ctx={window,Audio};vm.createContext(ctx);for(const f of ["n5-word-audio-index","n5-word-audio"])vm.runInContext(read("www/js/"+f+".js"),ctx);return window.n5QuestWordAudio;}
test("native recordings are selected by exact spelling and reading, not homophones",()=>{
 const a=harness();assert.equal(a.count,745);assert.equal(lock.records.length,745);
 for(const r of lock.records)assert.equal(a.find(r.word,r.reading),r.sha);
 assert.ok(a.find("学校","がっこう"));assert.equal(a.find("学校","がく"),null);assert.equal(a.find("日"),null);assert.ok(a.find("日","ひ"));assert.equal(a.find("日","にち"),null);
 assert.equal(a.find("学校","ガッコウ"),a.find("学校","がっこう"));
 assert.deepEqual([...a.readings("にち · ひ")],["にち","ひ"]);assert.equal(a.find("日","にち · ひ"),null);
});
test("local playback waits until the recording ends, cancels old clips, and permits fallback on failure",async()=>{
 const clips=[];class Audio{constructor(src){this.src=src;this.events={};clips.push(this);}addEventListener(k,fn){this.events[k]=fn;}play(){return Promise.resolve();}pause(){this.paused=true;}}
 const a=harness(Audio),sha=a.find("学校","がっこう"),p=a.play(sha,.8);assert.equal(clips[0].playbackRate,.8);assert.equal(clips[0].src,"assets/word-audio/"+sha+".mp3");
 const second=a.play(sha);assert.equal(await p,false);assert.equal(clips[0].paused,true);clips[1].events.ended();assert.equal(await second,true);
 const third=a.play(sha);clips[2].events.error();assert.equal(await third,null);
});
test("lesson, dictionary, SRS, kanji details and central voice are routed to recordings",()=>{
 const app=read("www/js/app.js"),voice=read("www/js/japanese-voice.js"),html=read("www/index.html"),sw=read("www/sw.js");
 assert.ok(app.includes('speak(${JSON.stringify(w[0])},${JSON.stringify(w[1])})'));
 assert.match(app,/speak\(w.jp,w.reading\)/);assert.match(app,/n5QuestReadingAudio\?\.mount/);
 assert.match(read("www/js/n5-dictionary-ui.js"),/speak\(w.jp,w.reading\)/);
 assert.match(voice,/recordings\?\.find\(text,reading\)/);assert.match(voice,/await recordings.play/);
 assert.ok(html.indexOf('src="js/n5-word-audio.js"')<html.indexOf('src="js/japanese-voice.js"'));
 assert.match(html,/id="writingReadingAudio"/);
 for(const f of ["n5-word-audio-index","n5-word-audio","n5-reading-audio"])assert.ok(sw.includes('"./js/'+f+'.js"'));
 assert.doesNotMatch(read("www/js/stage7-learning.js"),/href="https:\/\/funjapaneselearning/);
 assert.match(read("www/assets/word-audio/NOTICE.txt"),/CC BY-SA 4.0/);
});
test("all selected recordings are verified and present when CI packages the audio",()=>{
 const paths=lock.records.map(r=>path.join(root,"www/assets/word-audio",r.sha+".mp3"));
 if(process.env.CI||paths.some(f=>fs.existsSync(f))){
 assert.ok(paths.every(f=>fs.existsSync(f)),"Missing packaged native clips");for(let i=0;i<paths.length;i++){const b=fs.readFileSync(paths[i]),r=lock.records[i];assert.equal(b.length,r.size);assert.equal(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),r.sha);}
 }
 assert.match(read("package.json"),/prepare-word-audio.cjs/);
});
