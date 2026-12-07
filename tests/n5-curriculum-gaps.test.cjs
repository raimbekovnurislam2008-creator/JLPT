"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www");
const load=name=>fs.readFileSync(path.join(root,name),"utf8");
const context={window:{}};
vm.runInNewContext(load("js/n5-vocab-expansion.js"),context);
const bank=context.window.n5QuestCurriculumGaps;
test("gap pack has 10 stable lessons and 100 distinct vocabulary entries",()=>{
 assert.equal(bank.lessons.length,10);
 assert.equal(bank.words.length,100);
 assert.equal(new Set(bank.words.map(w=>w[0])).size,100);
 bank.lessons.forEach((l,i)=>{
  assert.equal(l.id,21+i);
  assert.equal(l.words.length,10);
  assert.ok(l.grammar&&l.example&&l.localized.en&&l.localized.ja);
  l.words.forEach(w=>assert.ok(bank.gloss[w[0]][0]));
 });
});
test("each lesson includes checked grammar and reading answer keys",()=>{
 assert.equal(bank.grammar.length,10);
 assert.equal(bank.reading.length,10);
 for(const l of bank.lessons){
  const qs=bank.get(l.id);
  assert.equal(qs.length,2);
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
 assert.match(load("sw.js"),/n5quest-v53/);
 assert.match(load("sw.js"),/n5-vocab-expansion\.js/);
});
