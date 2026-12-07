"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),app=read("js/app.js");
function actualBanks(){
 const language={value:"ru",addEventListener(){}},ctx={window:{},document:{querySelector:()=>language}};
 vm.createContext(ctx);
 for(const file of ["n5-exam-patterns","n5-mastery-bank","n5-mock-exam","n5-exam-prep","n5-mock-extra","n5-vocab-expansion","n5-lesson-guides","n5-kanji-dictionary","n5-listening-scenes","n5-srs"])vm.runInContext(read("js/"+file+".js"),ctx,{filename:file});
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
function valid(q){
 assert.equal(q[2].length,4,q[0]);assert.equal(new Set(q[2]).size,4,q[0]);assert.equal(q[2][q[3]],q[1],q[0]);assert.ok(typeof q[4]==="string"&&q[4].length>0,q[0]);
}
test("release candidate: actual 80 lessons generate valid quizzes in Russian, English and Japanese",()=>{
 const {run,language}=actualBanks();
 assert.equal(run("lessons.length"),80);
 assert.equal(run("reviewWords().length"),1056);
 for(const lang of ["ru","en","ja"]){
  language.value=lang;
  for(const q of run("lessons.flatMap(l=>prepareQuizQuestions(lessonQuizQuestions(l)))"))valid(q);
 }
});
test("release candidate: all 20 full mocks in each locale use production question banks and section quotas",()=>{
 const {run,language,ctx}=actualBanks(),keys=["kanji","vocab","grammar","reading","listening"];
 for(const lang of ["ru","en","ja"]){
  language.value=lang;
  const pools=run("({vocab:localizeQuizBank(questions.vocab,'vocab'),kanji:localizeQuizBank(questions.kanji,'kanji'),grammar:questions.grammar,reading:readingPracticeQuestions(),listening:listeningPracticeQuestions()})");
  for(const type of ["jlpt","nat"]){
   const signatures=new Set();
   for(let variant=1;variant<=10;variant++){
    const mock=ctx.window.n5QuestMock.build(type,variant,pools);
    assert.equal(mock.total,67);
    assert.equal(mock.seconds,5400);
    assert.deepEqual(Array.from(mock.phases,p=>p.seconds),[1200,2400,1800]);
    assert.deepEqual(keys.map(k=>mock.questions.filter(q=>q[6].section===k).length),[12,9,17,5,24]);
    assert.equal(new Set(mock.questions.map(q=>q[0])).size,67);
    for(const q of mock.questions)valid(q);
    for(const q of mock.questions.filter(q=>q[6].section==="listening"))assert.ok(q[5]?.audio);
    signatures.add(mock.questions.map(q=>q[0]).join("|"));
   }
   assert.equal(signatures.size,10);
  }
  const diagnostic=ctx.window.n5QuestExamPrep.buildDiagnostic(pools);
  assert.equal(diagnostic.total,30);for(const q of diagnostic.questions)valid(q);
 }
});
test("release candidate: every precached file exists and no duplicated asset entries",()=>{
 const sw=read("sw.js"),entries=JSON.parse(sw.match(/const ASSETS = (\[[\s\S]*?\]);/)[1].replace(/,\s*\]/,"]"));
 assert.equal(new Set(entries).size,entries.length);
 for(const file of entries)assert.ok(fs.existsSync(path.join(root,file)),file);
});

test("native audio coverage is measured against actual production vocabulary and kanji readings",()=>{
 const {ctx,run}=actualBanks();
 for(const file of ["n5-word-audio-index","n5-word-audio"])vm.runInContext(read("js/"+file+".js"),ctx);
 const a=ctx.window.n5QuestWordAudio,words=run("reviewWords()"),kanji=run("allKanjiForWriting");
 const matched=words.filter(w=>a.readings(w.reading).some(r=>a.find(w.jp,r))||(!a.readings(w.reading).length&&a.find(w.jp))).length;
 const readings=kanji.flatMap(k=>a.readings(k[1]).map(r=>({char:k[0],reading:r})));
 const recorded=readings.filter(k=>a.find(k.char,k.reading)).length;
 console.log("NATIVE_AUDIO_COVERAGE "+JSON.stringify({vocab:matched,vocabTotal:words.length,kanjiReadings:recorded,kanjiReadingsTotal:readings.length}));
 assert.ok(matched>=300,"Native word coverage unexpectedly low");
 assert.ok(recorded>0,"No exact kanji reading recordings");
});
