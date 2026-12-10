"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www");
const load=name=>fs.readFileSync(path.join(root,name),"utf8");
const context={window:{}};
vm.runInNewContext(load("js/n5-vocab-expansion.js"),context);
const bank=context.window.n5QuestCurriculumGaps;
test("gap pack has 60 stable lessons and 600 distinct vocabulary entries",()=>{
 assert.equal(bank.lessons.length,60);
 assert.equal(bank.words.length,600);
 assert.equal(new Set(bank.words.map(w=>w[0])).size,600);
 bank.lessons.forEach((l,i)=>{
  assert.equal(l.id,21+i);
  assert.equal(l.words.length,10);
  assert.ok(l.grammar&&l.example&&l.localized.en&&l.localized.ja);
  l.words.forEach(w=>assert.ok(bank.gloss[w[0]][0]));
 });
});
test("each lesson includes checked grammar and reading answer keys",()=>{
 assert.equal(bank.grammar.length,60);
 assert.equal(bank.reading.length,90);
 for(const l of bank.lessons){
  const qs=bank.get(l.id);
  assert.equal(qs.length,l.id>=71?6:l.id>=61?5:l.id>=51?12:2);
  for(const q of qs){
   assert.equal(q[2].length,4);
   assert.equal(new Set(q[2]).size,4);
   assert.equal(q[2][q[3]],q[1]);
   assert.ok(q[4].length>5);
  }
  assert.equal(qs[1][6].section,"reading");
  assert.ok(qs[1][5].passage);
 }
 assert.equal(bank.get(999).length,0);
});
test("new lessons enter course, review, grammar and reading practice and offline cache",()=>{
 const app=load("js/app.js"),stage=load("js/stage7-learning.js");
 assert.match(app,/lessons\.push\(\.\.\.gapCurriculum\.lessons\)/);
 assert.match(app,/extraVocab\.push\(\.\.\.gapCurriculum\.words\)/);
 assert.match(app,/questions\.grammar\.push\(\.\.\.gapCurriculum\.grammar\)/);
 assert.match(app,/readingSets\.push\(\.\.\.gapCurriculum\.reading\)/);
 assert.match(app,/n5QuestCurriculumGaps\?\.get\(lesson\.id\)/);
 assert.match(stage,/coreLessonIds\(\)/);
 assert.match(load("sw.js"),/n5quest-v101/);
 assert.match(load("sw.js"),/n5-vocab-expansion\.js/);
});

test("extended lesson IDs do not overlap legacy course and new words are distinct from the old vocabulary",()=>{
 const app=load("js/app.js");
 const legacy=new Set();
 for(const match of app.matchAll(/words:(\[\[.*?\]\]),grammar:/g))for(const word of JSON.parse(match[1]))legacy.add(word[0]);
 for(const key of ["stage3Themes","extraVocab","stage3Vocab","stage3BonusVocab"]){const m=app.match(new RegExp("const "+key+"=(\\[.*?\\]);","s"));if(m)for(const w of (key==="stage3Themes"?JSON.parse(m[1]).flatMap(t=>t.words):JSON.parse(m[1])))legacy.add(w[0]);}
 for(const w of context.window.n5QuestVocabExpansion.words)legacy.add(w[0]);
 for(const w of bank.words)assert.ok(!legacy.has(w[0]),w[0]+" duplicates legacy vocabulary");
});

test("50 new kanji have unique signs, readings, two answer-safe exercises and are integrated in practice",()=>{
 assert.equal(bank.kanji.length,50);
 assert.equal(new Set(bank.kanji.map(k=>k[0])).size,50);
 assert.equal(bank.kanjiQuestions.length,100);
 const app=load("js/app.js");
 const legacy=new Set(["extraKanji","stage3Kanji"].flatMap(key=>{const m=app.match(new RegExp("const "+key+"=(\\[.*?\\]);","s"));return JSON.parse(m[1]).map(k=>k[0]);}));
 for(const k of bank.kanji){assert.ok(!legacy.has(k[0]));legacy.add(k[0]);}
 assert.equal(legacy.size,120);
 for(let id=51;id<=60;id++)assert.equal(bank.kanjiByLesson[id].length,5);
 assert.match(app,/extraKanji\.push\(\.\.\.gapCurriculum\.kanji\)/);
 assert.match(app,/questions\.kanji\.push\(\.\.\.gapCurriculum\.kanjiQuestions\)/);
});

test("reading expansion has two original passages and four questions per lesson, with distinct questions and localized translations",()=>{
 const questions=[];for(let id=61;id<=70;id++){
 const qs=bank.get(id).filter(q=>q[6].section==="reading");assert.equal(qs.length,4);
 assert.equal(new Set(qs.map(q=>q[5].passage)).size,2);
 for(const q of qs){assert.ok(q[5].translation&&q[5].translationEn);assert.ok(["short","medium","information"].includes(q[5].format));questions.push(q);}
 }assert.equal(new Set(questions.map(q=>q[0])).size,40);
 assert.equal(new Set(questions.map(q=>q[5].passage)).size,20);
 assert.ok(questions.some(q=>q[5].format==="information"&&q[5].passage.includes("\n")));
 assert.match(load("js/app.js"),/q\[5\]\.translationEn\|\|readingTranslationsEn/);
});

test("listening expansion has 20 original dialogues and 40 checked questions without visible transcript before answering",()=>{
 assert.equal(bank.listening.length,40);
 assert.equal(new Set(bank.listening.map(q=>q.audio)).size,20);
 const keys=new Set();
 for(let id=71;id<=80;id++){
  const qs=bank.get(id).filter(q=>q[6].section==="listening");assert.equal(qs.length,4);assert.equal(new Set(qs.map(q=>q[5].audio)).size,2);
  for(const q of qs){assert.ok(q[5].audio&&q[5].topic);assert.ok(q[7].ru&&q[7].en&&q[7].ja);assert.ok(!keys.has(q[0]));keys.add(q[0]);}
 }
 const app=load("js/app.js");assert.match(app,/listeningSets\.push\(\.\.\.gapCurriculum\.listening\)/);
 const render=app.slice(app.indexOf("function renderQuestion()"),app.indexOf("function sectionName("));
 assert.doesNotMatch(render,/transcriptHtml\(extra\.audio\)/);
 assert.match(app,/transcript\.innerHTML=window\.n5QuestListening\?\.transcriptHtml\(q\[5\]\.audio\)/);
});
