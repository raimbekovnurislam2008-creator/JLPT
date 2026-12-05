"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");

const app=fs.readFileSync(path.join(__dirname,"../www/js/app.js"),"utf8");
function functions(){
 const begin=app.indexOf("function shuffledQuizArray(");
 const end=app.indexOf("function renderQuestion(",begin);
 assert.ok(begin>=0&&end>begin,"Actual app quiz generators are present");
 return app.slice(begin,end);
}
function harness(seed=5){
 const lessons=[{id:1,title:"Greetings",words:[
   ["こんにちは","konnichiwa","Hello"],
   ["ありがとう","arigatou","Thank you"],
   ["さようなら","sayonara","Goodbye"],
   ["おはよう","ohayou","Good morning"],
   ["こんばんは","konbanwa","Good evening"],
   ["すみません","sumimasen","Excuse me"],
   ["はい","hai","Yes"],
   ["いいえ","iie","No"]
 ]}];
 let counter=seed>>>0,rendered=0,navigated="";
 const math=Object.create(Math);
 math.random=()=>{counter=(1664525*counter+1013904223)>>>0;return counter/4294967296;};
 const context={
  window:{n5QuestExamPatterns:{get:()=>[]}},
  Math:math,lessons,quiz:null,localizedMeaning:(jp,meaning)=>meaning,
  localizedLesson:l=>l,currentLang:()=>"ru",
  isLessonUnlocked:i=>i===0,
  renderQuestion:()=>{rendered++;},go:page=>{navigated=page;}
 };
 vm.createContext(context);
 vm.runInContext(functions(),context,{filename:"app.js quiz functions"});
 return {context,lessons,get rendered(){return rendered},get navigated(){return navigated}};
}

test("lesson quiz no longer has the correct answer fixed in position zero",()=>{
 const positions=new Set(),questionOrders=new Set();
 for(let seed=1;seed<=18;seed++){
   const h=harness(seed);
   vm.runInContext("startLessonQuiz(1)",h.context);
   const questions=h.context.quiz.qs;
   assert.equal(questions.length,24);
   assert.equal(h.rendered,1);
   assert.equal(h.navigated,"quiz");
   questionOrders.add(questions.map(q=>q[0]).join("|"));
   for(const q of questions){
     assert.equal(q[2][q[3]],q[1],"answer key follows shuffled choice");
     assert.equal(new Set(q[2]).size,q[2].length,"no duplicate choices");
     assert.equal(q[2].length,4,"four options available");
     positions.add(q[3]);
   }
 }
 assert.ok(positions.size===4,"correct answer can occupy any of four choices");
 assert.ok(questionOrders.size>=4,"questions change between quiz attempts");
});

test("test question preparation does not mutate shared question banks or extra exam fields",()=>{
 const h=harness(9);
 const q=["日本","Japan",["Korea","China","Japan","Thailand"],2,"Japan country",{audio:"日本"}, {section:"listening"}];
 h.context.inputQuestions=[q];
 vm.runInContext("startCustomQuiz(inputQuestions,'Practice',null,'listening')",h.context);
 const played=h.context.quiz.qs[0];
 assert.equal(played[2][played[3]],"Japan");
 assert.equal(played[1],"Japan");
 assert.equal(played[5].audio,"日本");
 assert.equal(played[6].section,"listening");
 assert.deepEqual(q[2],["Korea","China","Japan","Thailand"]);
 assert.equal(q[3],2);
});

test("lesson quizzes guard locked or nonexistent lessons",()=>{
 const h=harness(21);
 vm.runInContext("startLessonQuiz(999)",h.context);
 assert.equal(h.context.quiz,null);
 assert.equal(h.rendered,0);
});

test("empty and malformed question banks do not grant progress",()=>{
 const h=harness(29);
 h.context.empty=[];
 vm.runInContext("startCustomQuiz(empty,'empty')",h.context);
 assert.equal(h.context.quiz,null);
 h.context.invalid=[["question","true",["wrong","true"],5,"Explanation"]];
 assert.throws(()=>vm.runInContext("startCustomQuiz(invalid,'bad')",h.context),/invalid correct answer index/);
 assert.equal(h.context.quiz,null);
});

test("question generation works for lessons containing fewer than five unique vocabulary words",()=>{
 const h=harness(3);
 h.lessons[0].words=h.lessons[0].words.slice(0,3);
 vm.runInContext("startLessonQuiz(1)",h.context);
 assert.equal(h.context.quiz.qs.length,9);
 for(const q of h.context.quiz.qs)assert.equal(q[2][q[3]],q[1]);
});

test("each lesson word is exercised in meaning, reverse-translation and reading",()=>{
 const h=harness(42);
 vm.runInContext("startLessonQuiz(1)",h.context);
 const qs=h.context.quiz.qs;
 assert.equal(qs.length,h.lessons[0].words.length*3);
 assert.equal(qs.filter(q=>q[0].startsWith("Что означает")).length,8);
 assert.equal(qs.filter(q=>q[0].startsWith("Как по-японски")).length,8);
 assert.equal(qs.filter(q=>q[0].startsWith("Как читается")).length,8);
 for(const q of qs){
  assert.equal(q[2][q[3]],q[1]);
  assert.ok(q[4].length>5,"each answer has an explanation");
 }
});
