"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const sceneCode=read("js/n5-listening-scenes.js"),dialogueCode=read("js/n5-listening-dialogue.js"),topicCode=read("js/n5-topic-insights.js");
const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js"),voiceCode=read("js/japanese-voice.js");
function scenes(){const ctx={window:{}};vm.runInNewContext(sceneCode,ctx);return ctx.window.n5QuestListeningScenes;}
function dialogues(voice){
 const ctx={window:{n5QuestVoice:voice},setTimeout(fn){fn();return 0;}};
 vm.runInNewContext(dialogueCode,ctx);
 return ctx.window.n5QuestListening;
}
function topics(){
 const ctx={window:{},document:{querySelector(s){return s==="#language"?{value:"ru",addEventListener(){}}:null;}},state:{mistakes:[]}};
 vm.runInNewContext(topicCode,ctx);return ctx.window.n5QuestTopics;
}
test("20 new N5 spoken scenarios cover everyday situations with distinct validated answers",()=>{
 const s=scenes();
 assert.equal(s.listening.length,20);
 assert.ok(s.topics.length>=8);
 assert.equal(new Set(s.listening.map(x=>x.q)).size,20);
 for(const item of s.listening){
  assert.ok(s.topics.includes(item.topic));
  assert.equal(item.opts.length,4);
  assert.equal(new Set(item.opts).size,4);
  assert.equal(item.opts[item.correct],item.opts[0]);
  assert.ok(item.audio.length>28);
  for(const l of ["ru","en","ja"])assert.ok(item.explainI18n[l].length>5);
 }
});
test("speaker turns preserve all spoken text and escape dialogue markup",()=>{
 const d=dialogues();
 const original="女：おはようございます。男：今日は何時に会いますか。女：九時です。";
 const turns=JSON.parse(JSON.stringify(d.turns(original)));
 assert.equal(turns.length,3);
 assert.deepEqual(turns.map(t=>t.speaker),["女","男","女"]);
 assert.equal(turns.map(t=>t.text).join(""),"おはようございます。今日は何時に会いますか。九時です。");
 assert.equal(d.spokenText(original),"おはようございます。今日は何時に会いますか。九時です。");
 assert.equal(d.hasRoles(original),true);
 assert.equal(d.hasRoles("わたしは学生です。"),false);
 assert.equal(d.turns("何時ですか。").length,1);
 const safe=d.transcriptHtml("男：<img src=x>。女：はい。");
 assert.ok(safe.includes("&lt;img src=x&gt;"));
 assert.ok(!safe.includes("<img"));
 assert.ok(safe.includes('n5-dialogue-speaker'));
});
test("dialogue playback waits for each previous speaker and can cancel future turns",async()=>{
 const calls=[],resolvers=[];
 const d=dialogues({speakAndWait(text,rate){calls.push({text,rate});return new Promise(resolve=>resolvers.push(resolve));},speak(){}});
 const callback=[];
 const promise=d.play("女：はい。男：わかりました。女：ありがとう。",.9,turn=>callback.push(turn));
 assert.equal(calls.length,1);
 assert.equal(calls[0].text,"はい。");
 assert.equal(callback[0].total,3);
 resolvers.shift()(true);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(calls.length,2);
 assert.equal(calls[1].text,"わかりました。");
 d.stop();
 resolvers.shift()(true);
 assert.equal(await promise,false);
 assert.equal(calls.length,2,"cancel prevents a third spoken line");
});
test("topics are grouped from real unresolved mistakes; repeated failures are counted separately",()=>{
 const mod=topics();
 assert.equal(mod.classify({topic:"shopping",section:"listening",audio:"いくらですか。"}),"shopping");
 assert.equal(mod.classify({section:"grammar",question:"はをに"}),"particles");
 assert.equal(mod.classify({section:"kanji",question:"学校"}),"kanji");
 const stats=mod.summarize([
  {question:"りんごは何円ですか。",section:"listening",topic:"shopping",attempts:3},
  {question:"シャツはいくらですか。",section:"listening",topic:"shopping",attempts:1},
  {question:"りんごは何円ですか。",section:"listening",topic:"shopping",attempts:3},
  {question:"わたし ___ 学生です。",section:"grammar",attempts:2},
  {question:"",section:"listening"},
  {question:"一昨日の天気は？",section:"listening",topic:"weather",attempts:1}
 ]);
 assert.equal(stats[0].topic,"shopping");
 assert.equal(stats[0].questions,2);
 assert.equal(stats[0].repeats,2);
 assert.equal(stats.find(x=>x.topic==="particles").repeats,1);
 assert.equal(stats.find(x=>x.topic==="weather").questions,1);
});
test("app persists new topic and increments attempts when the same question is missed again",()=>{
 const begin=app.indexOf("function answer(i){"),end=app.indexOf("function nextQuestion(){",begin);
 assert.ok(begin>0&&end>begin);
 const buttons=Array.from({length:4},()=>({disabled:false,classList:{add(){}},setAttribute(){},insertAdjacentText(){}}));
 const feedback={"#feedback":{innerHTML:""},"#nextQ":{hidden:true}};
 const state={mistakes:[],skillStats:{},attempts:0,correct:0};
 const question=["今日は何時に会いますか。","九時",["七時","八時","九時","十時"],2,"九時", {audio:"女：九時に会いましょう。",topic:"time"},{section:"listening"}];
 const ctx={window:{n5QuestTopics:topics()},state,quiz:null,document:{querySelectorAll:()=>buttons,querySelector:()=>null},
 $:selector=>feedback[selector],today:()=>"2026-12-07",currentLang:()=>"ru",save(){},addXP(){},stage4Text:()=>"",questText:()=>"",readingTranslationsEn:{}};
 vm.createContext(ctx);vm.runInContext(app.slice(begin,end),ctx);
 for(let i=0;i<2;i++){
  ctx.quiz={qs:[question],index:0,answered:false,score:0,wrong:[],skill:"listening"};
  vm.runInContext("answer(0)",ctx);
 }
 assert.equal(state.mistakes.length,1);
 assert.equal(state.mistakes[0].attempts,2);
 assert.equal(state.mistakes[0].topic,"time");
 assert.equal(state.mistakes[0].firstSeen,"2026-12-07");
 assert.equal(state.mistakes[0].options.length,4);
 assert.equal(state.skillStats.listening.total,2);
});
test("topic review reuses saved original choices and only selects the requested topic",()=>{
 const s=read("js/n5-mistake-review.js");
 assert.match(s,/function chooseTopic\(topic\)/);
 assert.match(s,/n5QuestTopics\?\.classify\(item\)===topic/);
 assert.match(s,/slice\(0,10\)\.map\(question\)/);
 assert.match(s,/startCustomQuiz\(qs,words\(\)\.quiz,null,"mixed"\)/);
});
test("Japanese browser speech can await utterance end for sequential playback",async()=>{
 const utterances=[],browser={getVoices:()=>[{lang:"ja-JP"}],cancel(){},speak(u){utterances.push(u);}};
 const win={speechSynthesis:browser};
 const doc={querySelector(){return null;},body:{appendChild(){}}};
 function Utterance(text){this.text=text;}
 vm.runInNewContext(voiceCode,{window:win,document:doc,SpeechSynthesisUtterance:Utterance,console});
 const pending=win.n5QuestVoice.speakAndWait("こんにちは",.88);
 assert.equal(utterances.length,1);
 assert.equal(utterances[0].text,"こんにちは");
 assert.equal(utterances[0].rate,.88);
 utterances[0].onend();
 assert.equal(await pending,true);
});
test("new scripts and CSS are offline, loaded in right order, and do not change cloud schema",()=>{
 assert.ok(html.indexOf('src="js/n5-listening-scenes.js"')<html.indexOf('src="js/app.js"'));
 assert.ok(html.indexOf('src="js/n5-topic-insights.js"')>html.indexOf('src="js/n5-mistake-review.js"'));
 for(const path of ["js/n5-listening-scenes.js","js/n5-topic-insights.js","css/n5-dialogues-topics.css"])
  assert.ok(sw.includes('"./'+path+'"'),path);
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 assert.ok(html.includes('id="n5TopicInsights"'));
 assert.ok(html.includes('id="n5DialogueSpeaker"')||app.includes('id="n5DialogueSpeaker"'));
 assert.ok(read("css/n5-dialogues-topics.css").includes('data-theme="dark"'));
 assert.doesNotMatch(topicCode,/localStorage|Supabase|fetch\s*\(/);
 assert.doesNotMatch(sceneCode,/localStorage|Supabase|fetch\s*\(/);
});
