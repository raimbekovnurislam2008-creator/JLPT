/* Extract exact production study targets; never include learner data. */
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=f=>fs.readFileSync(path.join(root,f),"utf8");
function collect(){
 const language={value:"ru",addEventListener(){}},ctx={window:{},document:{querySelector:()=>language}};
 vm.createContext(ctx);const run=s=>vm.runInContext(s,ctx),load=f=>run(read("js/"+f+".js"));
 for(const f of ["n5-exam-patterns","n5-mastery-bank","n5-mock-exam","n5-exam-prep","n5-mock-extra","n5-vocab-expansion","n5-lesson-guides","n5-kanji-dictionary","n5-listening-scenes","n5-srs","n5-word-audio-index","n5-word-audio","n5-listening-dialogue","n5-conversation-data"])load(f);
 const app=read("js/app.js"),slice=(a,b)=>{const x=app.indexOf(a),y=app.indexOf(b,x);if(x<0||y<x)throw Error("Bank anchor "+a);return app.slice(x,y);};
 run(app.slice(0,app.indexOf("let state=load()")));run(app.match(/const glossBook=\{[\s\S]*?\};/)[0]);run(slice("const allKanjiForWriting=","let writingIndex="));run(slice("function reviewLang()","function reviewMeaning("));
 const w=ctx.window,native=w.n5QuestWordAudio,words=run("reviewWords()"),kanji=run("allKanjiForWriting");
 const pairs=[],allWords=[];
 for(const x of words){const r=native.readings(x.reading);if(r.length===1){allWords.push([x.jp,r[0]]);if(!native.find(x.jp,r[0]))pairs.push([x.jp,r[0]]);}}
 for(const k of kanji)for(const r of native.readings(k[1]))if(!native.find(k[0],r))pairs.push([k[0],r]);
 const sentences=new Set();
 for(const s of run("listeningSets"))for(const turn of w.n5QuestListening.turns(s.audio))sentences.add(turn.text);
 for(const s of w.n5QuestConversations.scenes)for(const t of s.turns){sentences.add(t.prompt);sentences.add(t.correct);}
 for(const r of run("readingSets"))sentences.add(r.passage);
 return JSON.parse(JSON.stringify({pairs,allWords,kanji:kanji.map(x=>x[0]),sentences:[...sentences]}));
}
module.exports={collect};if(require.main===module)process.stdout.write(JSON.stringify(collect()));
