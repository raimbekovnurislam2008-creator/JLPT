"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const app=read("js/app.js"),mockScript=read("js/n5-mock-exam.js"),extraScript=read("js/n5-mock-extra.js"),html=read("index.html"),sw=read("sw.js");
function env(){
 const window={};vm.runInNewContext(mockScript,{window},{filename:"n5-mock-exam.js"});
 return window.n5QuestMock;
}
function pools(){
 const answer=[ "A","B","C","D" ];
 const sections=["vocab","kanji","grammar","reading","listening"];
 return Object.fromEntries(sections.map(key=>[key,Array.from({length:100},(_,i)=>[
  key+" №"+i,answer[1],answer,1,"Reason "+i,{audio:key==="listening"?"Japanese spoken line "+i:undefined}, {section:key}
 ])]));
}
test("ten variants per exam have deterministic, balanced sections",()=>{
 const engine=env(),sources=pools();
 const specs={jlpt:[67,5400],nat:[67,5400]};
 for(const [type,[count,seconds]] of Object.entries(specs)){
  const variants=Array.from({length:10},(_,i)=>engine.build(type,i+1,sources));
  assert.deepEqual(variants.map(v=>v.total),Array(10).fill(count));
  assert.equal(new Set(variants.map(v=>v.questions.map(q=>q[0]).join('|'))).size,10);
  for(const variant of variants){
   assert.equal(variant.seconds,seconds);
   assert.equal(variant.questions.length,count);
   assert.equal(new Set(variant.questions.map(q=>q[0])).size,count);
   for(const name of engine.KEYS){
    assert.equal(variant.questions.filter(q=>q[6].section===name).length,engine.CONFIG[type].counts[name]);
   }
  }
  assert.deepEqual(JSON.parse(JSON.stringify(variants[0].questions.map(q=>q[0]))),JSON.parse(JSON.stringify(engine.build(type,1,sources).questions.map(q=>q[0]))));
  assert.notEqual(variants[0].questions.map(q=>q[0]).join("|"),variants[1].questions.map(q=>q[0]).join("|"));
  assert.notEqual(variants[1].questions.map(q=>q[0]).join("|"),variants[2].questions.map(q=>q[0]).join("|"));
 }
 assert.equal(sources.vocab[0][6].section,"vocab","source banks not mutated");
});
test("invalid variants and inadequate pools fail safely instead of delivering an empty exam",()=>{
 const engine=env();
 for(const variant of [0,11,1.5,NaN])assert.throws(()=>engine.build("jlpt",variant,pools()),/Variant/);
 assert.throws(()=>engine.build("fake",1,pools()),/Unknown/);
 const bad=pools();bad.reading=bad.reading.slice(0,3);
 assert.throws(()=>engine.build("jlpt",1,bad),/Not enough unique/);
});
test("twelve additional original listening dialogues and reading passages are available",()=>{
 const ctx={window:{}};vm.runInNewContext(extraScript,ctx,{filename:"n5-mock-extra.js"});
 const data=ctx.window.n5QuestMockExtra;
 assert.equal(data.reading.length,12);
 assert.equal(data.listening.length,12);
 for(const kind of ["reading","listening"]){
  const arr=data[kind];
  assert.equal(new Set(arr.map(q=>q.q)).size,arr.length);
  for(const q of arr){
   assert.equal(q.correct,0);
   assert.equal(q.opts.length,4);
   assert.equal(new Set(q.opts).size,4);
   assert.ok(q.explainI18n.ru&&q.explainI18n.en&&q.explainI18n.ja);
   if(kind==="reading"){assert.ok(q.passage.length>30);assert.ok(q.translationEn.length>20);}
   else assert.ok(q.audio.length>20);
  }
 }
});
test("mock score report shows per-skill, two scoring groups, unanswered counts and nonofficial notice",()=>{
 const engine=env();
 const report=engine.summarize({
  vocab:{total:18,answered:13,correct:10},
  kanji:{total:12,answered:12,correct:8},
  grammar:{total:18,answered:18,correct:15},
  reading:{total:10,answered:0,correct:0},
  listening:{total:10,answered:5,correct:4}
 });
 assert.equal(report.knowledge.total,58);
 assert.equal(report.knowledge.answered,43);
 assert.equal(report.knowledge.correct,33);
 assert.equal(report.listening.total,10);
 assert.equal(report.listening.correct,4);
 assert.equal(report.sections.reading.skipped,10);
 assert.equal(report.sections.vocab.skipped,5);
 const view=engine.summaryHtml({sections:report.sections},"ru");
 assert.match(view,/не официальные баллы/);
 assert.match(view,/Аудирование/);
 assert.match(view,/Пропущено/);
 assert.match(view,/startQuiz\('reading'\)/);
 assert.match(engine.historyHtml({sections:report.sections},"en"),/Listening/);
});
test("answer handler in exam records selection without revealing correctness or audio transcript",()=>{
 const engine=env();
 const begin=app.indexOf("function answer(i){"),end=app.indexOf("function nextQuestion(){",begin);
 assert.ok(begin>=0&&end>begin);
 const selected=[];
 const btns=Array.from({length:4},(_,i)=>({disabled:false,classList:{add(value){selected.push([i,value]);}},
  insertAdjacentText(){throw Error("Exam must not append a correct/wrong symbol");},
  setAttribute(name,value){selected.push([i,name,value]);}}));
 const elements={"#feedback":{innerHTML:""},"#nextQ":{hidden:true}};
 const quiz={qs:[["聞いて答えますか。","正解",["誤り","違い","正解","別"],2,"The correct answer",{audio:"こんにちは。"}, {section:"listening"}]],
  exam:true,examType:"jlpt",sectionStats:{},index:0,score:0,answered:false,wrong:[],skill:"exam"};
 const state={skillStats:{},mistakes:[],attempts:0,correct:0};
 const ctx={quiz,state,window:{n5QuestMock:engine},document:{querySelectorAll:()=>btns,querySelector:()=>null},$:(s)=>elements[s],
  today:()=>"2026-12-07",currentLang:()=>"ru",stage4Text:()=>"",questText:()=>"",addXP(){},save(){},readingTranslationsEn:{}};
 vm.createContext(ctx);vm.runInContext(app.slice(begin,end),ctx);
 vm.runInContext("answer(1)",ctx);
 assert.equal(quiz.answered,true);
 assert.equal(quiz.score,0);
 assert.equal(quiz.wrong.length,1);
 assert.equal(state.skillStats.listening.total,1);
 assert.equal(quiz.sectionStats.listening.total,1);
 assert.equal(elements["#nextQ"].hidden,false);
 assert.match(elements["#feedback"].innerHTML,/Ответ сохранён/);
 assert.doesNotMatch(elements["#feedback"].innerHTML,/The correct answer|正解/);
 assert.ok(!selected.some(([i,value])=>value==="correct"||value==="wrong"));
 assert.ok(selected.some(([i,value])=>i===1&&value==="selected"));
});
test("listening transcripts are withheld during timed exam but become available after training answers",()=>{
 const begin=app.indexOf("function renderQuestion(){"),end=app.indexOf("function sectionName(",begin);
 assert.ok(begin>0&&end>begin);
 const engine=env(),elements={"#quizContent":{innerHTML:""},".listen-btn":{onclick:null},"#voiceRate":{value:""}};
 const quiz={qs:[["きょうは何時ですか。","三時",["三時","四時","五時","六時"],0,"三時",{audio:"男：今日は三時に会います。"}, {section:"listening"}]],index:0,exam:true,title:"JLPT N5",lessonId:null,skill:"exam"};
 const ctx={quiz,window:{n5QuestMock:engine},$:(s)=>elements[s],questText:()=>"Listen",stage4Text:()=>"Choose",currentLang:()=>"ru",
  currentVoiceRate:.95,formatClock:()=>"90:00",playQuestionAudio(){},interactiveKanjiHtml:x=>x,examSeconds:5400};
 vm.createContext(ctx);vm.runInContext(app.slice(begin,end),ctx);vm.runInContext("renderQuestion()",ctx);
 assert.ok(elements["#quizContent"].innerHTML.includes("n5-mock-audio-rule"));
 assert.ok(!elements["#quizContent"].innerHTML.includes('id="listeningScript"'));
 quiz.exam=false;vm.runInContext("renderQuestion()",ctx);
 assert.ok(elements["#quizContent"].innerHTML.includes('id="listeningScript"'));
 assert.match(elements["#quizContent"].innerHTML,/class="script-toggle" hidden/);
});
test("UI, offline cache, and existing app integrations support native Android updates",()=>{
 for(const id of ["jlptVariant","natVariant"])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 for(const name of ["n5-mock-exam.js","n5-mock-extra.js"]){
  assert.ok(html.includes('src="js/'+name+'"'));
  assert.ok(sw.includes('"./js/'+name+'"'));
 }
 assert.ok(html.includes('href="css/n5-mock-exam.css"'));
 assert.ok(sw.includes('"./css/n5-mock-exam.css"'));
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 assert.match(app,/window\.n5QuestMock\.summaryHtml\(record,currentLang\(\)\)/);
 assert.match(app,/variant:quiz\.examVariant/);
 assert.match(app,/window\.n5QuestMock\?\.historyHtml/);
 assert.match(app,/function playQuestionAudio\(/);
 assert.match(app,/quiz\.exam\?\x60<div class="feedback neutral"/);
 assert.match(app,/window\.n5QuestMockExtra\.listening/);
 assert.match(html,/onclick="startMockExam\('jlpt'\)"/);
 assert.match(html,/onclick="startMockExam\('nat'\)"/);
});

test("exam phases match 21/22/24 and 20/40/30 minutes; elapsed time survives background throttling",()=>{
 const engine=env();for(const type of ["jlpt","nat"]){const e=engine.build(type,10,pools());assert.deepEqual(Array.from(e.phases,p=>[p.start,p.end,p.seconds]),[[0,21,1200],[21,43,2400],[43,67,1800]]);}
 assert.equal(engine.remaining(120000,1000),119);assert.equal(engine.remaining(120000,120001),0);
 for(const type of ["jlpt","nat"]){const picker=html.match(new RegExp('<select id="'+type+'Variant"[^>]*>([\\s\\S]*?)</select>'))[1];assert.equal((picker.match(/<option /g)||[]).length,10);}
});
test("contextual kanji subtypes are balanced and repeated scripts are avoided when possible",()=>{
 const engine=env(),pool=pools();pool.kanji=pool.kanji.map((q,i)=>{q[6]={section:"kanji",kind:i<50?"reading":"writtenForm"};return q;});
 pool.listening=pool.listening.map((q,i)=>{q[5]={audio:"script "+Math.floor(i/2)};return q;});
 for(let v=1;v<=10;v++){const e=engine.build("nat",v,pool);assert.equal(e.questions.filter(q=>q[6].kind==="reading").length,7);assert.equal(e.questions.filter(q=>q[6].kind==="writtenForm").length,5);assert.equal(new Set(e.questions.filter(q=>q[6].section==="listening").map(q=>q[5].audio)).size,24);}
});
test("section timeout skips unanswered questions and does not reset earned score",()=>{
 const start=app.indexOf("function advanceExamPhase("),end=app.indexOf("function finishQuiz(",start);const built=env().build("nat",1,pools());
 const ctx={quiz:{examPhases:built.phases,examPhaseIndex:0,index:5,answered:false,score:3,qs:built.questions},examSeconds:0,window:{},renderQuestion(){},finishQuiz(t){ctx.finished=t;}};
 vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);vm.runInContext("advanceExamPhase(true)",ctx);
 assert.equal(ctx.quiz.index,21);assert.equal(ctx.examSeconds,2400);assert.equal(ctx.quiz.score,3);assert.equal(ctx.quiz.phaseTimedOut,true);
 vm.runInContext("advanceExamPhase()",ctx);assert.equal(ctx.quiz.index,43);assert.equal(ctx.examSeconds,1800);vm.runInContext("advanceExamPhase()",ctx);assert.equal(ctx.finished,true);
});
