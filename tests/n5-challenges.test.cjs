"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
vm.runInNewContext(read("js/n5-challenges.js"),{window});const api=window.n5QuestChallenges,now=new Date(2026,11,7,12).getTime();
test("daily challenges count distinct real events, never award extra XP",()=>{
 const p={xp:20};for(let i=0;i<10;i++)assert.equal(api.record(p,"correct","q"+i,now),true);
 assert.equal(api.record(p,"correct","q0",now),false);
 for(let i=0;i<5;i++)api.record(p,"review","w"+i,now);
 api.record(p,"lesson","1",now);const s=api.status(p,now);
 assert.equal(s.dailyDone,true);assert.equal(s.achievements.find(a=>a.id==="daily").done,true);assert.equal(p.xp,20);
 assert.equal(api.status(p,now+86400000).dailyDone,false);assert.equal(api.status(p,now+90*86400000).achievements.find(a=>a.id==="daily").done,true);
});
test("Monday-to-Sunday weekly goals use distinct items across days and persist earned medal",()=>{
 const p={};for(let d=0;d<4;d++){for(let i=0;i<13;i++)api.record(p,"correct","q"+(d*13+i),now+d*86400000);for(let i=0;i<5;i++)api.record(p,"review","w"+(d*5+i),now+d*86400000);if(d<3)api.record(p,"dialogue","s"+d,now+d*86400000);}
 const s=api.status(p,now+3*86400000);assert.equal(s.weekStart,"2026-12-07");assert.equal(s.weekEnd,"2026-12-13");assert.equal(s.weeklyDone,true);
 assert.equal(api.status(p,now+7*86400000).weeklyDone,false);assert.equal(api.status(p,now+90*86400000).achievements.find(a=>a.id==="weekly").done,true);
});
test("cloud merges sets without double-counting and can unlock challenge across devices",()=>{
 const a={},b={};for(let i=0;i<6;i++)api.record(a,"correct","q"+i,now);for(let i=4;i<10;i++)api.record(b,"correct","q"+i,now);
 for(let i=0;i<5;i++)api.record(b,"review","w"+i,now);api.record(a,"dialogue","shop",now);
 const p={challenges:api.merge(a.challenges,b.challenges,now)},s=api.status(p,now);assert.equal(s.daily[0].value,10);assert.equal(s.dailyDone,true);
 assert.equal(api.merge(p.challenges,p.challenges,now).days["2026-12-07"].correct.length,10);
});
test("historical badges reflect real existing progress, no fabricated challenge events",()=>{
 const p={xp:1000,done:[1,2,3,4,5],reviewCards:Object.fromEntries(Array.from({length:50},(_,i)=>["k"+i,{}])),dialogueBest:{a:3,b:3,c:3}};
 const s=api.status(p,now);assert.equal(s.dailyDone,false);assert.equal(s.weeklyDone,false);assert.equal(s.achievements.filter(a=>a.done).length,5);
 assert.notEqual(api.questionId(["x","y",[],0,"",{audio:"a"}],"listening"),api.questionId(["x","y",[],0,"",{audio:"b"}],"listening"));
});
test("challenge hooks are attached before existing saves, offline and cloud merge wired",()=>{
 const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js"),cloud=read("js/cloud-sync.js");
 for(const k of ["lesson","review","writing"])assert.ok(app.includes('record(state,"'+k+'"'));
 assert.ok(app.includes('ch.record(state,"correct"'));assert.ok(read("js/n5-conversation-ui.js").includes('record(state,"dialogue"'));
 for(const f of ["n5-challenges","n5-challenges-ui"])assert.ok(sw.includes('"./js/'+f+'.js"'));
 assert.match(html,/id="n5ChallengePanel"/);assert.match(cloud,/merged.challenges/);
});
