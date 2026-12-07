"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
vm.runInNewContext(read("js/n5-intensive.js"),{window});const api=window.n5QuestIntensive;
const now=new Date(2026,11,7,12).getTime();
const make=(date,minutes=120,type="nat",newLimit=10)=>({examPlan:{enabled:true,type,date,minutes,newLimit,updatedAt:now},skillStats:{vocab:{total:20,correct:3},kanji:{total:20,correct:5},grammar:{total:20,correct:17},reading:{total:20,correct:18},listening:{total:20,correct:18}}});
test("calendar dates are validated, countdown uses local dates and invalid/past modes have no tasks",()=>{
 assert.equal(api.remainingDays("2026-12-14",now),7);assert.equal(api.remainingDays("2026-02-30",now),null);
 assert.equal(api.plan(make("2026-12-06"),now).steps.length,0);assert.equal(api.plan({},now).phase,"inactive");
 const p=api.plan(make("2026-12-07"),now);assert.equal(p.phase,"exam");assert.equal(p.minutes,15);assert.ok(p.steps.every(s=>["srs","review"].includes(s.key)));
});
test("daily workload exactly fits chosen duration, with no full mock in last two days",()=>{
 for(const minutes of api.DURATIONS)for(let d=0;d<=20;d++){
  const date=new Date(2026,11,7+d,12);const iso=[date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
  const p=api.plan(make(iso,minutes),now);
  assert.equal(p.steps.reduce((n,s)=>n+s.minutes,0),d===0?15:minutes);
  assert.ok(p.steps.every(s=>s.minutes>0));
  if(d<=2)assert.ok(p.steps.every(s=>!["mock","diagnostic"].includes(s.key)));
  if(p.steps.some(s=>s.key==="mock"))assert.ok(minutes>=90);
 }
});
test("weak skills and selected exam inform priorities; new card limits are validated and synced",()=>{
 const p=make("2026-12-14",120,"nat",30);
 assert.equal(api.plan(p,now).ranked[0].skill,"vocab");
 p.examHistory=[{examType:"jlpt",completedAt:now,sections:{grammar:{total:17,correct:0}}},{examType:"nat",completedAt:now-100,sections:{kanji:{total:12,correct:1},vocab:{total:9,correct:9},grammar:{total:17,correct:17},reading:{total:5,correct:5},listening:{total:24,correct:24}}}];
 assert.equal(api.plan(p,now).ranked[0].skill,"kanji");
 assert.equal(api.newLimit(p),30);assert.equal(api.newLimit({examPlan:{newLimit:999}}),10);assert.equal(api.newLimit({examPlan:{newLimit:0}}),0);
 assert.equal(api.mergeSettings(p.examPlan,{...p.examPlan,enabled:false,updatedAt:now+1}).enabled,false);
});
test("intensive mode is linked to actual existing practice, settings, cloud merge and offline cache",()=>{
 const html=read("index.html"),app=read("js/app.js"),sw=read("sw.js"),cloud=read("js/cloud-sync.js");
 for(const id of ["n5Intensive","n5IntensiveForm","n5IntensiveShortcut","n5IntensiveCountdown","n5IntensiveTasks"])assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1);
 assert.match(app,/n5QuestIntensive\?\.newLimit\(state\)/);assert.match(cloud,/merged\.examPlan/);assert.ok(sw.includes('"./js/n5-intensive.js"'));
});
