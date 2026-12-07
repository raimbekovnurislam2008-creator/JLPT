/* Collect exact N5 study material from the production data, without running the UI.
 * No learner data or external text is sent to a service. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const root=path.join(__dirname,"../www"),read=f=>fs.readFileSync(path.join(root,f),"utf8");
function collect(){
 const language={value:"ru",addEventListener(){}},ctx={window:{},document:{querySelector:()=>language}};
 vm.createContext(ctx);
 const run=s=>vm.runInContext(s,ctx),load=f=>run(read("js/"+f+".js"));
 for(const f of ["n5-exam-patterns","n5-mastery-bank","n5-mock-exam","n5-exam-prep","n5-mock-extra","n5-vocab-expansion","n5-lesson-guides","n5-kanji-dictionary","n5-listening-scenes","n5-srs","n5-word-audio-index","n5-word-audio","n5-listening-dialogue","n5-conversation-data","n5-neural-audio"])load(f);
 const app=read("js/app.js"),slice=(a,b)=>{const x=app.indexOf(a),y=app.indexOf(b,x);if(x<0||y<x)throw Error("Bank anchor "+a);return app.slice(x,y);};
 run(app.slice(0,app.indexOf("let state=load()")));run(app.match(/const glossBook=\{[\s\S]*?\};/)[0]);run(slice("const allKanjiForWriting=","let writingIndex="));run(slice("function reviewLang()","function reviewMeaning("));
 const w=ctx.window,native=w.n5QuestWordAudio,neural=w.n5QuestNeuralAudio,entries=new Map(),files=new Map(),stats={vocab:0,kanji:0,listening:0,dialogue:0,reading:0};
 const model="VOICEVOX-0.26.2-normal-v1";
 function add(text,reading="",speaker="",kind="vocab",spoken=text){
  text=String(text??"").trim();reading=String(reading??"").trim();spoken=String(spoken??"").trim();
  if(!text||!spoken||spoken.length>500||!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(spoken)||/[A-Za-z]/.test(spoken))return;
  const k=neural.key(text,reading,speaker);if(entries.has(k))return;
  // Two distinct standard styles. Speaker roles are explicit; no names are narrated.
  const voice=["男","男性","父","兄","弟","駅員","医者","A","learner"].includes(speaker)?3:2;
  const id=crypto.createHash("sha256").update(JSON.stringify([model,voice,spoken])).digest("hex");
  entries.set(k,id);files.set(id,{id,text:spoken,voice});stats[kind]++;
 }
 for(const item of run("reviewWords()")){
  const rs=native.readings(item.reading),r=rs.length===1?rs[0]:"";
  if(native.find(item.jp,item.reading))continue;
  // Match the displayed reading when supplied. Do not invent a reading for ambiguous kanji.
  if(r)add(item.jp,item.reading,"","vocab",r);
  else if(!rs.length&&!/^\p{Script=Han}$/u.test(item.jp))add(item.jp,item.reading,"","vocab",item.jp);
  // Unqualified playback uses a complete word, not a guessed isolated kanji.
  if(!/^\p{Script=Han}$/u.test(item.jp)&&!native.find(item.jp)&&rs.length<=1)add(item.jp,"","","vocab",r||item.jp);
 }
 for(const k of run("allKanjiForWriting"))for(const r of native.readings(k[1]))if(!native.find(k[0],r))add(k[0],r,"","kanji",r);
 const scripts=run("listeningSets").map(x=>x.audio);
 for(const script of scripts){if(typeof script!=="string")continue;for(const t of w.n5QuestListening.turns(script))add(t.text,"",t.speaker,"listening");}
 for(const scene of w.n5QuestConversations.scenes)for(const t of scene.turns){add(t.prompt,"","partner","dialogue");add(t.correct,"","learner","dialogue");}
 for(const item of run("readingSets"))add(item.passage,"","","reading");
 return {entries:[...entries],files:[...files.values()],stats};
}
module.exports={collect};
if(require.main===module){const plan=collect();console.log(JSON.stringify({keys:plan.entries.length,clips:plan.files.length,stats:plan.stats}));}
