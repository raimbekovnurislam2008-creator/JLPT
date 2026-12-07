"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const root=path.join(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),{collect}=require("../scripts/human-audio-plan.cjs");
function load(data,Audio){
 const window={n5QuestHumanAudioData:data},ctx={window,Audio};vm.createContext(ctx);
 for(const f of ["n5-word-audio-index","n5-word-audio","n5-human-audio"])vm.runInContext(read("www/js/"+f+".js"),ctx);return window.n5QuestHumanAudio;
}
test("human audio import plan uses actual curriculum readings and exact dialogue turns",()=>{
 const a=collect();assert.ok(a.allWords.length>=700);assert.ok(a.pairs.length>=200);assert.ok(a.kanji.length>=120);assert.ok(a.sentences.length>=200);assert.deepEqual(a,collect());
 const groups=require("../data/native-listening-candidates.json");assert.ok(groups.length>=8);assert.ok(groups.flatMap(x=>x[1]).length>=100);
 for(const [name,rows] of groups){assert.ok(name&&new Set(rows).size===rows.length&&rows.length>=4);}
});
test("native listening questions use exact recording and distinguish word readings",async()=>{
 const id="a".repeat(64),id2="b".repeat(64),clips=[];
 class Audio{constructor(src){this.src=src;this.events={};clips.push(this);}addEventListener(k,fn){this.events[k]=fn;}play(){return Promise.resolve();}pause(){this.paused=true;}}
 const a=load({words:[["日","にち",id],["日","ひ",id2]],sentences:[["水を飲みます。",id]],exercises:[{id:"tatoeba-1",audio:"水を飲みます。",sha:id,topic:"食べ物",question:"何を飲みますか。",options:["水","お茶","牛乳","コーヒー"]},{id:"bad",audio:"違う文。",sha:id,question:"?",options:["a","b","c","d"]}]},Audio);
 assert.equal(a.findWord("日","にち"),id);assert.equal(a.findWord("日","ひ"),id2);assert.equal(a.findWord("日"),null);assert.equal(a.findWord("日","つき"),null);
 assert.equal(a.questions().length,1);assert.equal(a.questions()[0][1],"水");assert.equal(a.questions()[0][5].humanAudio,id);assert.equal(a.findSentence("水を飲みます。"),id);assert.equal(a.findSentence("水を飲みません。"),null);
 const first=a.play(id);const second=a.play(id2);assert.equal(await first,false);assert.equal(clips[0].paused,true);clips[1].events.ended();assert.equal(await second,true);
});
test("human audio is preferred before neural speech; native-only exercises never fall back to synthetic",()=>{
 const app=read("www/js/app.js"),voice=read("www/js/japanese-voice.js"),html=read("www/index.html");
 assert.ok(voice.indexOf("await human.play")<voice.indexOf("await neural.play"));
 assert.match(app,/human.length>=12\?human:listeningPracticeQuestions\(\)/);assert.match(app,/extra.humanAudio&&window.n5QuestHumanAudio/);
 assert.match(app,/await window.n5QuestHumanAudio.play\(extra.humanAudio,currentVoiceRate\)/);
 assert.ok(html.indexOf('src="js/n5-human-audio.js"')<html.indexOf('src="js/japanese-voice.js"'));
 assert.match(read(".github/workflows/android-beta-release.yml"),/python3 scripts\/prepare-human-audio.py/);
});
test("full package verifies human recording bytes, provenance, exact exercise keys and native speakers",()=>{
 if(process.env.N5_VERIFY_HUMAN!=="1")return;
 const window={};vm.runInNewContext(read("www/js/n5-human-audio-data.js"),{window});
 const d=window.n5QuestHumanAudioData,a=load(d);
 assert.ok(d.words.length>=10);assert.ok(a.questions().length>=12);
 const credits=d.credits;assert.ok(new Set(credits.filter(c=>c.source==="Tatoeba").map(c=>c.author)).size>=2);
 for(const c of credits){assert.ok(c.author&&c.license&&c.size>100);assert.match(c.sha256,/^[a-f0-9]{64}$/);const b=fs.readFileSync(path.join(root,"www/assets/human-audio",c.sha256+".mp3"));assert.equal(b.length,c.size);assert.equal(crypto.createHash("sha256").update(b).digest("hex"),c.sha256);if(c.source==="Tatoeba"){assert.equal(c.nativeLevel,"self-reported 5");assert.ok(c.sentenceId&&c.audioId);assert.doesNotMatch(c.license,/NC|ND/i);}}
 const ids=new Set(credits.map(c=>c.sha256));for(const x of [...d.words,...d.sentences])assert.ok(ids.has(x.at(-1)));for(const x of d.exercises)assert.ok(ids.has(x.sha));
 console.log("HUMAN_COVERAGE "+JSON.stringify({words:d.words.length,sentences:d.sentences.length,exercises:a.questions().length,kanjiWithExamples:Object.keys(d.examples).length}));
});
