"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const code=read("js/n5-exam-prep.js"),dash=read("js/n5-prep-dashboard.js"),mock=read("js/n5-mock-exam.js");
const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js"),cloud=read("js/cloud-sync.js");
function prep(){const window={};vm.runInNewContext(code,{window});return window.n5QuestExamPrep;}
function questions(skill,n=45){return Array.from({length:n},(_,i)=>[skill+" 問題 "+i,"答え",["誤１","答え","誤２","誤３"],1,"explanation",{audio:skill==="listening"?"男：こんにちは。":undefined},{section:skill}]);}
function banks(n=45){return Object.fromEntries(["vocab","kanji","grammar","reading","listening"].map(k=>[k,questions(k,n)]));}
function dashboard(state){
 const window={},document={querySelector:()=>null};
 vm.runInNewContext(dash,{window,document,state});return window.n5QuestPrepDashboard;
}
test("answer exposure keys are stable, section-scoped and saved only once per question",()=>{
 const p=prep(),state={};
 const v=questions("vocab",3)[0],k=questions("kanji",3)[0];
 assert.equal(p.record(v,state),true);
 assert.equal(p.record(v,state),false);
 assert.equal(state.seenQuestions.vocab.length,1);
 assert.equal(p.record(k,state),true);
 assert.notEqual(p.key(v,"vocab"),p.key(v,"kanji"));
 assert.equal(p.seenFor(state,"vocab").length,1);
 const untagged=[...v];untagged[6]=undefined;
 assert.equal(p.record(untagged,state,"vocab"),false,"skill fallback must work with old vocabulary questions");
 assert.equal(p.record(untagged,state,"reading"),true);
 assert.ok(state.seenQuestions.reading.length===1);
});
test("fresh-first practice never duplicates an item within a session; reused only on exhaustion",()=>{
 const p=prep(),pool=questions("grammar",13),seen=pool.slice(0,8).map(q=>p.key(q,"grammar"));
 const first=p.pick(pool,5,"grammar",seen);
 assert.equal(first.questions.length,5);
 assert.equal(first.unseen,5);assert.equal(first.reused,0);
 assert.equal(new Set(first.questions.map(q=>q[0])).size,5);
 assert.ok(first.questions.every(q=>!seen.includes(p.key(q,"grammar"))));
 const all=p.pick(pool,9,"grammar",seen);
 assert.equal(all.unseen,5);assert.equal(all.reused,4);
 assert.equal(new Set(all.questions.map(q=>q[0])).size,9);
 assert.deepEqual(p.pick(pool,9,"grammar",seen).questions.map(q=>q[0]),all.questions.map(q=>q[0]));
});
test("30-question diagnostic preserves six unique valid questions in each of five skills",()=>{
 const p=prep(),pool=banks(12),seen={grammar:pool.grammar.slice(0,10).map(q=>p.key(q,"grammar"))};
 const built=p.buildDiagnostic(pool,seen);
 assert.equal(built.total,30);assert.equal(built.seconds,2700);
 assert.equal(new Set(built.questions.map(q=>p.key(q,q[6].section))).size,30);
 for(const skill of p.SKILLS)assert.equal(built.questions.filter(q=>q[6].section===skill).length,6);
 assert.equal(built.coverage.grammar.unseen,2);
 assert.equal(built.coverage.grammar.reused,4);
 assert.throws(()=>p.buildDiagnostic(banks(4)),/Not enough/);
});
test("mock JLPT/NAT variants remain balanced while preferring answered-question novelty",()=>{
 const window={n5QuestExamPrep:prep()};vm.runInNewContext(mock,{window});
 const p=window.n5QuestExamPrep,eng=window.n5QuestMock,pools=banks(48);
 const history={vocab:pools.vocab.slice(0,42).map(q=>p.key(q,"vocab"))};
 const exam=eng.build("jlpt",2,pools,history);
 assert.equal(exam.total,67);
 assert.equal(exam.questions.filter(q=>q[6].section==="vocab").length,9);
 assert.equal(exam.coverage.bySkill.vocab.unseen,6);
 assert.equal(exam.coverage.bySkill.vocab.reused,3);
 assert.equal(exam.coverage.bySkill.listening.reused,0);
 assert.ok(exam.questions.filter(q=>q[6].section==="vocab").slice(0,6).every(q=>!history.vocab.includes(p.key(q,"vocab"))));
 assert.equal(eng.build("nat",3,pools).total,67);
});
test("cloud merge unions opaque seen IDs without resetting other progress",()=>{
 const p=prep(),a={vocab:["a","b"],grammar:["g1"]},b={vocab:["b","c"],reading:["r1"]};
 const joined=p.mergeSeen(a,b);
 assert.deepEqual(JSON.parse(JSON.stringify(joined.vocab)),["a","b","c"]);
 assert.deepEqual(JSON.parse(JSON.stringify(joined.grammar)),["g1"]);
 assert.deepEqual(JSON.parse(JSON.stringify(joined.reading)),["r1"]);
 assert.match(cloud,/merged\.seenQuestions/);
 assert.match(cloud,/new Set\(\[\.\.\.localIds,\.\.\.remoteIds\]/);
 assert.match(cloud,/merged\.reviewCards/);
 assert.match(cloud,/merged\.examHistory/);
});
test("7-day plan uses last real diagnostic and prioritizes weak skills",()=>{
 const state={skillStats:{vocab:{total:80,correct:75}},mistakes:[],examHistory:[
  {examType:"diagnostic",score:18,total:30,sections:{
    vocab:{total:6,answered:6,correct:6},kanji:{total:6,answered:6,correct:5},
    grammar:{total:6,answered:6,correct:1},reading:{total:6,answered:6,correct:3},
    listening:{total:6,answered:6,correct:3}
  }}
 ]};
 const dashboardApi=dashboard(state),evaluation=dashboardApi.evaluate(state);
 assert.equal(evaluation.recent,true);
 assert.equal(evaluation.priorities[0].skill,"grammar");
 assert.equal(evaluation.priorities.find(r=>r.skill==="vocab").percent,100,"latest diagnostic rather than unrelated lifetime stats");
 const week=dashboardApi.plan(state,120);
 assert.equal(week.length,7);
 assert.equal(week[0].steps[0].key,"grammar");
 assert.equal(week[5].steps[0].key,"mixed");
 assert.equal(week[6].steps[0].key,"diagnostic");
 assert.ok(week.every(day=>day.steps.reduce((sum,t)=>sum+t.minutes,0)===120));
 assert.ok(dashboardApi.plan(state,30).every(day=>day.steps.reduce((sum,t)=>sum+t.minutes,0)===30));
});
test("new learner cannot be misclassified as exam-ready with zero attempts",()=>{
 const state={skillStats:{},examHistory:[],mistakes:[]},api=dashboard(state);
 const e=api.evaluate(state);
 assert.equal(e.recent,false);
 assert.equal(e.priorities.length,5);
 assert.ok(e.priorities.every(r=>r.percent===null&&r.total===0));
 assert.equal(api.latestDiagnostic(state),null);
 assert.equal(api.plan(state,45).length,7);
});
test("actual app integrates 30-question diagnostic with existing timed exam scoring",()=>{
 const start=app.indexOf("function startDiagnosticN5(){"),end=app.indexOf("function startExamClock(){",start);
 assert.ok(start>0&&end>start);
 const pool=banks(10),p=prep();
 const ctx={window:{n5QuestExamPrep:p},state:{seenQuestions:{}},quiz:null,examSeconds:0,
  questions:{vocab:pool.vocab,kanji:pool.kanji,grammar:pool.grammar},
  localizeQuizBank:(qs)=>qs,readingPracticeQuestions:()=>pool.reading,listeningPracticeQuestions:()=>pool.listening,
  currentLang:()=>"ru",startCustomQuiz(qs,title){ctx.quiz={qs,title}},renderQuestion(){ctx.renders=(ctx.renders||0)+1},
  startExamClock(){ctx.clock=true}};
 vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);
 vm.runInContext("startDiagnosticN5()",ctx);
 assert.equal(ctx.quiz.qs.length,30);
 assert.equal(ctx.quiz.exam,true);
 assert.equal(ctx.quiz.examType,"diagnostic");
 assert.equal(ctx.examSeconds,2700);
 assert.equal(ctx.quiz.examNovelty.unseen,30);
 assert.equal(ctx.clock,true);
 assert.equal(ctx.renders,1);
 assert.match(app,/n5QuestExamPrep\?\.record\(q,state,skill\)/);
 assert.match(app,/coverage:quiz\.examNovelty\|\|null/);
});
test("new routes and assets are cached offline, translated and retain Android updater",()=>{
 const ids=["n5PrepDashboard","n5PrepStart","n5PrepScores","n5PrepDays","n5PrepDailyMinutes","n5PrepPracticeStart"];
 for(const id of ids)assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.ok(html.indexOf('src="js/n5-exam-prep.js"')<html.indexOf('src="js/app.js"'));
 assert.ok(html.indexOf('src="js/n5-prep-dashboard.js"')>html.indexOf('src="js/app.js"'));
 for(const path of ["js/n5-exam-prep.js","js/n5-prep-dashboard.js","css/n5-prep-dashboard.css"])assert.ok(sw.includes('"./'+path+'"'));
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 assert.match(dash,/ru:\{/);assert.match(dash,/en:\{/);assert.match(dash,/ja:\{/);
 assert.match(dash,/not an official/);
 assert.doesNotMatch(code,/localStorage\.|fetch\s*\(/);
 assert.match(html,/src="js\/android-updater.js"/);
});

test("readiness needs two distinct recent full variants with verified unfamiliar answers per exam type",()=>{
 const now=Date.parse("2026-12-07T12:00:00Z"),api=dashboard({});
 const counts={vocab:9,kanji:12,grammar:17,reading:5,listening:24};
 function record(type,variant,overrides={}){
  const sections=Object.fromEntries(Object.entries(counts).map(([k,total])=>[k,{total,answered:total,correct:Math.ceil(total*.9)}]));
  const evidence=Object.fromEntries(Object.entries(sections).map(([k,s])=>[k,{answered:s.answered,correct:s.correct,fresh:s.answered,freshCorrect:s.correct}]));
  return {examType:type,variant,total:67,date:"2026-12-07",completedAt:now,sections,evidence,...overrides};
 }
 const a=record("nat",1),b=record("nat",2),c=record("jlpt",1);
 let result=api.examReadiness({examHistory:[a,a,b,c]},now);
 assert.equal(result.nat.ready,true);assert.equal(result.nat.qualified.length,2);assert.equal(result.jlpt.ready,false);
 assert.equal(api.assessMock({...a,evidence:null},now).qualifies,false);
 assert.equal(api.assessMock({...a,timedOut:true},now).qualifies,false);
 assert.equal(api.assessMock({...a,completedAt:now-15*86400000},now).qualifies,false);
 const familiar=record("nat",3);for(const v of Object.values(familiar.evidence)){v.fresh=0;v.freshCorrect=0;}
 assert.equal(api.assessMock(familiar,now).qualifies,false);
 const partial=record("nat",4);partial.sections.reading.answered=4;partial.sections.reading.correct=4;partial.evidence.reading={answered:4,correct:4,fresh:4,freshCorrect:4};
 assert.equal(api.assessMock(partial,now).qualifies,false);
 const weak=record("nat",5);weak.sections.reading.correct=3;weak.evidence.reading.correct=3;weak.evidence.reading.freshCorrect=3;
 assert.equal(api.assessMock(weak,now).qualifies,false);
 assert.ok(api.assessMock(weak,now).weak.includes("reading"));
});
test("recommendations use latest mock, count skipped items in denominator and allocate actual 45 minute check",()=>{
 const state={examHistory:[{examType:"diagnostic",date:"2026-12-01",sections:{vocab:{total:6,answered:6,correct:6}}},{examType:"nat",date:"2026-12-07",sections:{vocab:{total:9,answered:5,correct:5}}}],mistakes:[]};
 const api=dashboard(state),e=api.evaluate(state);
 assert.equal(e.record.examType,"nat");assert.equal(e.priorities.find(r=>r.skill==="vocab").percent,56);
 assert.equal(api.plan(state,120)[6].steps[0].minutes,45);
 assert.equal(api.plan(state,45)[6].steps.length,1);
 assert.equal(api.plan(state,30)[6].steps[0].key,"mixed");
 for(const n of [30,45,60,90,120])assert.ok(api.plan(state,n).every(day=>day.steps.reduce((s,x)=>s+x.minutes,0)===n));
 assert.match(app,/const wasNew=typeof window/);
 assert.match(app,/if\(wasNew\)\{evidence\.fresh\+\+;if\(ok\)evidence\.freshCorrect\+\+;/);
 assert.match(app,/evidence:quiz\.examEvidence\|\|null/);
 assert.match(html,/id="n5PrepEvidence"/);
});
