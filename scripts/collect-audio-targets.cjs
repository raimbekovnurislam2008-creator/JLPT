/* Read the actual production lesson and dictionary banks, not a guessed list. */
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),app=read("js/app.js");
function actualBanks(){
 const language={value:"ru",addEventListener(){}},ctx={window:{},document:{querySelector:()=>language}};
 vm.createContext(ctx);
 for(const file of ["n5-exam-patterns","n5-mastery-bank","n5-mock-exam","n5-exam-prep","n5-mock-extra","n5-vocab-expansion","n5-open-vocabulary","n5-lesson-guides","n5-kanji-dictionary","n5-listening-scenes","n5-srs"])vm.runInContext(read("js/"+file+".js"),ctx,{filename:file});
 const slice=(a,b)=>{const start=app.indexOf(a),end=app.indexOf(b,start);assert.ok(start>=0&&end>start,a);return app.slice(start,end);};
 // Execute production data declarations and the real builders, without a browser DOM.
 vm.runInContext(app.slice(0,app.indexOf("let state=load()")),ctx);
 vm.runInContext(app.match(/const glossBook=\{[\s\S]*?\};/)[0],ctx);
 vm.runInContext(slice("const allKanjiForWriting=","let writingIndex="),ctx);
 vm.runInContext(slice("function reviewLang()","function reviewMeaning("),ctx);
 vm.runInContext(slice("function shuffledQuizArray(","function startLessonQuiz("),ctx);
 vm.runInContext(slice("function readingPracticeQuestions(","function startQuiz("),ctx);
 return {ctx,language,run:expression=>vm.runInContext(expression,ctx)};
}

const {ctx,run}=actualBanks();
for(const file of ["n5-word-audio-index","n5-word-audio"])vm.runInContext(read("js/"+file+".js"),ctx);
const readings=ctx.window.n5QuestWordAudio.readings;
const vocab=Array.from(run("reviewWords()"),w=>{const exact=Array.from(readings(w.reading));const kanaOnly=/^[ぁ-ゖァ-ヶー]+$/u.test(w.jp);return {word:w.jp,raw:String(w.reading??""),readings:exact.length?exact:(kanaOnly?Array.from(readings(w.jp)):[]),readingFromSpelling:!exact.length&&kanaOnly};});
const kanji=Array.from(run("allKanjiForWriting"),k=>({word:k[0],raw:String(k[1]??""),readings:Array.from(readings(k[1]))}));
const listening=Array.from(run("listeningPracticeQuestions()"),q=>q[5]?.audio).filter(Boolean);
vm.runInContext(read("js/n5-listening-dialogue.js"),ctx);
const dialogue=ctx.window.n5QuestListening;
const listeningTurns=Object.fromEntries([...new Set(listening)].map(script=>[script,dialogue.turns(script).map(t=>({text:t.text,pieces:dialogue.sentencePieces(t.text)}))]));
process.stdout.write(JSON.stringify({vocab,kanji,listening,listeningTurns}));
