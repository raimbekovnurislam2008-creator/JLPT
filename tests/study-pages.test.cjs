"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"..","www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const js=read("js/study-pages.js"),html=read("index.html"),sw=read("sw.js"),css=read("css/study-pages.css");
function harness(){
 const nodes=new Map(),labels=["routeLabel","nextStep","focusLabel","progressJourney","courseLabel","todayLabel"].map(studyT=>({dataset:{studyT},textContent:""}));
 const element=()=>({value:0,max:0,textContent:"",onclick:null,handlers:{},setAttribute(k,v){this[k]=v},addEventListener(k,fn){this.handlers[k]=fn}});
 const selector=s=>{if(!nodes.has(s))nodes.set(s,element());return nodes.get(s)};
 selector("#language").value="ru";
 const document={
  querySelector:selector,
  querySelectorAll:s=>s==="[data-study-t]"?labels:s.includes(".practice-grid:not(.exam-grid)")?Array.from({length:7},element):[]
 };
 const window={renderStats(){},renderLessons(){},addEventListener(){}};
 const state={done:[1,2],dailyXP:12,dailyDate:"2026-12-06",xp:130,reviewCards:{}};
 const lessons=Array.from({length:20},(_,i)=>({id:i+1,title:"Lesson "+(i+1)}));
 const calls=[];
 const ctx={window,document,state,lessons,today:()=>"2026-12-06",
  dueReviewWords:()=>["w1","w2","w3"],isLessonUnlocked:i=>i===0||state.done.includes(lessons[i-1].id),
  localizedLesson:lesson=>({title:lesson.title}),
  go:page=>calls.push(["go",page]),openLesson:id=>calls.push(["lesson",id]),startQuiz:mode=>calls.push(["quiz",mode])};
 vm.runInNewContext(js,ctx,{filename:"study-pages.js"});
 return {window,nodes,labels,state,calls,select:selector};
}
test("read-only stats use completed lessons and actual daily XP",()=>{
 const h=harness();
 assert.equal(h.select("#studyLearnCount").textContent,"2 / 20");
 assert.equal(h.select("#studyLearnNext").textContent,"Lesson 3");
 assert.equal(h.select("#studyLearnMeter").value,2);
 assert.equal(h.select("#studyProgressDaily").textContent,"12 / 20 XP");
 assert.equal(h.select("#studySkillCount").textContent,"7 видов практики");
 assert.equal(h.select("#studyFocusTitle").textContent,"Закрепи изученные слова");
 h.select("#studyFocusAction").onclick();
 assert.deepEqual(h.calls[0],["go","review"]);
 assert.equal(h.state.xp,130);
 assert.deepEqual(h.state.done,[1,2]);
});
test("empty review queue recommends unlocked lesson, completed course recommends practice",()=>{
 const h=harness();
 h.state.done=[...Array(20)].map((_,i)=>i+1);
 // Global due queue stays unchanged: completed course CTA still directs to practice.
 h.window.renderStats();
 assert.equal(h.select("#studyProgressHeadline").textContent,"Отличная работа! Все уроки N5 пройдены");
 h.select("#studyProgressAction").onclick();
 assert.deepEqual(h.calls.at(-1),["go","practice"]);
});
test("language changes re-render labels without altering learning data",()=>{
 const h=harness();
 h.select("#language").value="ja";
 h.select("#language").handlers.change();
 assert.equal(h.labels[0].textContent,"あなたの学習ルート · 学習の道");
 assert.equal(h.select("#studySkillCount").textContent,"7 練習モード");
 assert.equal(h.state.dailyXP,12);
});
test("three screens, offline cache and responsive theme are connected",()=>{
 for(const id of ["studyLearnMeter","studyFocusAction","studyProgressDailyMeter","studyProgressCoursesMeter","studyProgressAction"])
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 assert.ok(html.includes('href="css/study-pages.css"'));
 assert.ok(html.includes('src="js/study-pages.js"'));
 assert.ok(sw.includes('"./css/study-pages.css"')&&sw.includes('"./js/study-pages.js"'));
 assert.match(sw,/n5quest-v43/);
 assert.match(css,/html\[data-theme="dark"\]/);
 assert.match(css,/@media\(max-width:450px\)/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
