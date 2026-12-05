"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"www/index.html"),"utf8");
const css=fs.readFileSync(path.join(root,"www/css/quest-next.css"),"utf8");
const js=fs.readFileSync(path.join(root,"www/js/quest-next.js"),"utf8");

test("visual dashboard has all live placeholders and maintains existing core IDs",()=>{
  const markers=[
    "questDashboard","questProgressPercent","questLessonRatio","questXPStat",
    "questAccuracy","questRankFill","questContinueButton","questContinueTitle",
    "questChapter1","questChapter2","questChapter3","questDailyDone",
    "heroProgress","lessonList","homeProgress","goalProgress","cloudStatus",
    "profileCloudHost","profileUpdateHost","page-quiz","page-profile","language",
    "lessonCount","homeReviewDue","reviewDueBadge"
  ];
  for (const marker of markers) {
    if(marker==="cloudStatus")continue; // injected by cloud-sync.js at runtime
    assert.match(html, new RegExp('id="'+marker+'"'),marker);
  }
  assert.match(html,/href="css\/quest-next.css"/);
  assert.match(html,/src="js\/quest-next.js"/);
  assert.match(css,/@media \(max-width:700px\)/);
  assert.match(css,/#page-quiz \.quiz-panel/);
  assert.match(css,/#page-profile \.profile-hero/);
  assert.match(css,/#page-learn \.path-banner/);
});
test("new UI never clears or mutates saved progress directly",()=>{
  assert.doesNotMatch(js,/localStorage\.setItem|localStorage\.removeItem/);
  assert.doesNotMatch(js,/state\.done\.push|state\.xp\s*=/);
  assert.match(js,/const saved = window\.save/);
});
function fixture(){
  const elements=new Map();
  function make(id){
    return {textContent:"",onclick:null,attributes:{},
      classList:{toggle(){}},setAttribute(k,v){this.attributes[k]=v;},
      style:{values:{},setProperty(k,v){this.values[k]=v}}};
  }
  function get(sel){if(!elements.has(sel))elements.set(sel,make(sel));return elements.get(sel)}
  const controls=[{dataset:{questL10n:"continue"},textContent:""}];
  const rewards=Array.from({length:3},()=>make("reward"));
  const lang={value:"ru",handlers:{},addEventListener(k,cb){this.handlers[k]=cb;}};
  const document={
    querySelector(sel){return sel==="#language"?lang:get(sel)},
    querySelectorAll(sel){
      if(sel==="[data-quest-l10n]")return controls;
      if(sel===".quest-reward-items > span")return rewards;
      return [];
    }
  };
  const lessons=Array.from({length:20},(_,i)=>({id:i+1,title:"Lesson "+(i+1)}));
  const state={done:[1,2,3],xp:120,streak:4,attempts:10,correct:8,dailyXP:12,dailyDate:"2026-12-05"};
  const events={};let saveCalls=0;let statsCalls=0;let opened=null;
  const window={
    save:()=>{saveCalls++;},renderStats:()=>{statsCalls++;},
    addEventListener:(event,fn)=>events[event]=fn
  };
  const context={document,window,lessons,state,today:()=>"2026-12-05",
    localizedLesson:x=>({title:x.title}),openLesson:id=>opened=id,go:p=>opened=p,
    console,Number,Array};
  vm.runInNewContext(js,context);
  return {context,elements,lang,state,window,controls,lessons,
    get saveCalls(){return saveCalls},get statsCalls(){return statsCalls},
    get opened(){return opened}};
}
test("dashboard reads real saved state and opens next eligible lesson",()=>{
  const f=fixture();const t=sel=>f.elements.get(sel)?.textContent;
  assert.equal(t("#questProgressPercent"),"15%");
  assert.equal(t("#questLessonRatio"),"3 / 20");
  assert.equal(t("#questXPStat"),"120 XP");
  assert.equal(t("#questAccuracy"),"80%");
  assert.equal(t("#questContinueTitle"),"Lesson 4");
  assert.equal(t("#questChapter1"),"3 / 7 завершено");
  assert.equal(f.elements.get("#questProgressRing").style.values["--ring"],"15");
  f.elements.get("#questContinueButton").onclick();
  assert.equal(f.opened,4);
});
test("dashboard updates after saves and cloud statistics refresh",()=>{
  const f=fixture();
  f.state.done.push(4);f.state.xp=145;
  f.window.save();
  assert.equal(f.saveCalls,1);
  assert.equal(f.elements.get("#questContinueTitle").textContent,"Lesson 5");
  assert.equal(f.elements.get("#questXPStat").textContent,"145 XP");
  f.state.done.push(5);
  f.window.renderStats();
  assert.equal(f.statsCalls,1);
  assert.equal(f.elements.get("#questLessonRatio").textContent,"5 / 20");
});
test("localized labels switch between RU/EN/JA without changing XP",()=>{
  const f=fixture();
  f.lang.value="ja";f.lang.handlers.change();
  assert.equal(f.controls[0].textContent,"学習を続ける");
  assert.equal(f.elements.get("#questXPStat").textContent,"120 XP");
  f.lang.value="en";f.lang.handlers.change();
  assert.equal(f.controls[0].textContent,"Continue learning");
});
test("completed path uses practice fallback without repeating lessons",()=>{
  const f=fixture();
  f.state.done=f.lessons.map(x=>x.id);
  f.window.save();
  assert.equal(f.elements.get("#questContinueTitle").textContent,"Все уроки N5 пройдены!");
  f.elements.get("#questContinueButton").onclick();
  assert.equal(f.opened,"practice");
});
