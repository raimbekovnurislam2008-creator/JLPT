"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
vm.runInNewContext(read("js/n5-analytics.js"),{window});const api=window.n5QuestAnalytics,now=new Date(2026,11,7,12).getTime(),DAY=86400000;
const event=(p,kind,skill,correct,at=now,id="device-one")=>api.track(p,kind,{skill,correct,now:at,id});
test("new analytics never fabricate earlier history from existing XP, visits or lifetime totals",()=>{
 const p={xp:1000,visitDays:["2026-12-06"],skillStats:{vocab:{total:50,correct:40}}};
 const s=api.snapshot(p,now);assert.equal(s.start,"");assert.equal(s.current.known,0);assert.equal(s.current.accuracy,null);assert.equal(s.comparable,false);assert.ok(s.days.every(d=>!d.known));
 event(p,"answer","vocab",false);const t=api.snapshot(p,now);assert.equal(t.current.known,1);assert.equal(t.current.active,1);assert.equal(t.current.attempts,1);assert.equal(t.current.accuracy,0);assert.equal(t.days.filter(d=>d.known).length,1);
});
test("counts answers including misses, review, lesson, writing and dialogue separately",()=>{
 const p={};for(let i=0;i<5;i++)event(p,"answer","kanji",i===0);for(let i=0;i<6;i++)event(p,"answer","vocab",i<5);
 for(const k of ["review","lesson","writing","dialogue"])event(p,k);
 const s=api.snapshot(p,now);assert.equal(s.current.attempts,11);assert.equal(s.current.correct,6);assert.equal(s.current.actions,15);assert.equal(s.current.review,1);assert.equal(s.weak.skill,"kanji");assert.ok(s.missing.includes("listening"));
});
test("device counter merge is idempotent and combines distinct devices without adding overlapping snapshots",()=>{
 const a={},b={};event(a,"answer","vocab",true);event(a,"answer","vocab",true);event(b,"answer","vocab",true);event(b,"answer","vocab",false,now,"device-two");
 const merged=api.merge(a.studyAnalytics,b.studyAnalytics,now),p={studyAnalytics:merged};assert.equal(api.snapshot(p,now).current.attempts,3);assert.equal(api.snapshot(p,now).current.correct,2);assert.equal(JSON.stringify(api.merge(merged,merged,now)),JSON.stringify(merged));
});
test("calendar windows, 84-day retention and complete-history comparison",()=>{
 const p={};event(p,"review",null,false,now-15*DAY);event(p,"answer","reading",true,now);const s=api.snapshot(p,now);assert.equal(s.comparable,true);assert.equal(s.previous.active,0);assert.equal(s.current.active,1);assert.equal(api.snapshot(p,now,28).days.length,28);
 const old=api.normalize(p.studyAnalytics,now+100*DAY);assert.equal(Object.keys(old.days).length,0);assert.equal(old.start,"2026-11-22");
 assert.equal(api.ordinal("2026-02-30"),null);
});
test("SRS status and complete mock history are grounded in existing records",()=>{
 const sections=Object.fromEntries(["vocab","kanji","grammar","reading","listening"].map(k=>[k,{total:1,answered:1,correct:1}]));
 const record={examType:"nat",total:67,score:50,variant:1,completedAt:now-100,sections};
 const p={reviewCards:{a:{dueAt:now-1,interval:25,streak:3},b:{dueAt:now+DAY,interval:1,streak:1}},examHistory:[record,record,{...record,variant:2,timedOut:true}]};
 const s=api.snapshot(p,now);assert.equal(s.memory.seen,2);assert.equal(s.memory.mastered,1);assert.equal(s.memory.due,1);assert.equal(s.exam.nat.length,1);assert.equal(s.exam.nat[0].score,50);
});
test("event hooks, offline modules and cloud merge are wired",()=>{
 const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js"),cloud=read("js/cloud-sync.js");
 for(const k of ["answer","review","lesson","writing"])assert.ok(app.includes('track(state,"'+k+'"'));
 assert.ok(read("js/n5-conversation-ui.js").includes('track(state,"dialogue"'));
 for(const f of ["n5-analytics","n5-analytics-ui"])assert.ok(sw.includes('"./js/'+f+'.js"'));
 assert.match(html,/id="n5AnalyticsPanel"/);assert.match(cloud,/merged.studyAnalytics/);
});
