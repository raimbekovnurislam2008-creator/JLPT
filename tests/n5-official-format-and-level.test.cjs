"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"../www");
const rankSrc=fs.readFileSync(path.join(root,"js/level-system.js"),"utf8");
const packSrc=fs.readFileSync(path.join(root,"js/n5-exam-patterns.js"),"utf8");
const appSrc=fs.readFileSync(path.join(root,"js/app.js"),"utf8");
const designSrc=fs.readFileSync(path.join(root,"js/quest-next.js"),"utf8");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
function environment(){const ctx={window:{}};vm.createContext(ctx);vm.runInContext(rankSrc,ctx);vm.runInContext(packSrc,ctx);return ctx.window;}
test("XP levels cross thresholds, persist in total XP, and reset only when XP reset",()=>{
 const {get}=environment().n5QuestLevel;
 for(const [xp,level,progress] of [[0,1,0],[249,1,249],[250,2,0],[499,2,249],[500,3,0],[999,4,249],[2000,9,0]]){
  const rank=get(xp,"ru");
  assert.equal(rank.level,level);
  assert.equal(rank.progress,progress);
  assert.equal(rank.percent,progress/250*100);
  assert.match(rank.label,new RegExp("Уровень "+level));
 }
 assert.equal(get(-500).level,1);
 assert.equal(get("no-data").level,1);
 assert.match(get(501,"en").label,/Level 3/);
 assert.match(get(501,"ja").label,/レベル ?3/);
});
test("main app and dashboard use the same learner rank instead of a frozen 500 XP label",()=>{
 assert.match(appSrc,/window\.n5QuestLevel\?\.get\(state\.xp,currentLang\(\)\)/);
 assert.match(designSrc,/window\.n5QuestLevel\?\.get\(xp,lang\(\)\)/);
 assert.doesNotMatch(designSrc,/\(xp%500\)/);
 assert.doesNotMatch(appSrc,/>=500\?"N5/);
 assert.ok(html.indexOf('src="js/level-system.js"')<html.indexOf('src="js/app.js"'));
});
test("20 lessons each have original four-choice grammar and short reading tasks",()=>{
 const {get,lessonIds}=environment().n5QuestExamPatterns;
 assert.equal(lessonIds.length,20);
 for(const id of lessonIds){
  const pair=get(id);
  assert.equal(pair.length,2,"lesson "+id);
  assert.equal(pair[0][6].section,"grammar");
  assert.equal(pair[1][6].section,"reading");
  for(const q of pair){
    assert.equal(q[2].length,4);
    assert.equal(q[2][q[3]],q[1]);
    assert.equal(new Set(q[2]).size,4);
    assert.ok(q[4].length>5);
  }
  assert.ok(pair[1][5].passage.length>15);
  assert.ok(pair[1][5].translation.length>15);
 }
 assert.equal(get(999).length,0);
});
test("lesson generator combines original exam-style tasks with word practice",()=>{
 assert.match(appSrc,/window\.n5QuestExamPatterns\?\.get\(lesson\.id\)/);
 assert.match(appSrc,/shuffledQuizArray\(\[\.\.\.questions,\.\.\.examStyle,\.\.\.masteryStyle\]\)/);
 assert.ok(html.indexOf('src="js/n5-exam-patterns.js"')<html.indexOf('src="js/app.js"'));
});

test("lesson study page exposes exam examples and reading passages before the quiz",()=>{
 assert.match(appSrc,/function lessonExamStudyHtml\(id\)/);
 assert.match(appSrc,/lessonExamStudyHtml\(id\)/);
 assert.match(appSrc,/lesson-jlpt-passage/);
 assert.match(appSrc,/interactiveKanjiHtml\(passage\)/);
});
