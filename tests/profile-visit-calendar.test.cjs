"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const source=read("js/profile-visit-calendar.js"),html=read("index.html"),css=read("css/profile-visit-calendar.css"),sw=read("sw.js");
const app=read("js/app.js"),cloud=read("js/cloud-sync.js"),profile=read("js/profile.js");
class Node{
 constructor(){this.children=[];this.attributes={};this.dataset={};this.events={};this.textContent="";this.value="";this.hidden=false;this.disabled=false;}
 setAttribute(key,val){this.attributes[key]=String(val);}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=[...items];}
 addEventListener(name,handler){this.events[name]=handler;}
 querySelectorAll(selector){return selector==="button[data-visit-date]"?this.children.filter(x=>x.dataset?.visitDate):[];}
}
function harness(initial={},withUI=false){
 const store=new Map(),state={done:[],xp:43,streak:2,...initial},elements=new Map(),docEvents={},winEvents={};
 const get=id=>{if(!elements.has(id))elements.set(id,new Node());return elements.get(id);};
 const document={
  visibilityState:"visible",
  querySelector(id){if(id==="#language"){const el=get(id);el.value="ru";return el;}
    if(!withUI&&id==="#profileVisitCalendar")return null;
    return withUI?get(id):null;},
  createElement(){return new Node();},
  addEventListener(name,cb){docEvents[name]=cb;}
 };
 const window={addEventListener(name,cb){winEvents[name]=cb;}};
 const ctx={window,document,state,localStorage:{
   getItem:key=>store.has(key)?store.get(key):null,
   setItem:(key,val)=>store.set(key,String(val))
 },save(){ctx.saves++;},saves:0,Date,Intl};
 vm.createContext(ctx);vm.runInContext(source,ctx,{filename:"profile-visit-calendar.js"});
 return {api:window.n5QuestVisitCalendar,state,store,document,ctx,elements,get,docEvents,winEvents};
}
test("date keys use the device's local calendar day, including leap years",()=>{
 const {api}=harness();
 assert.equal(api.dateKey(new Date(2026,11,7,0,1)),"2026-12-07");
 assert.equal(api.validDate("2028-02-29"),true);
 assert.equal(api.validDate("2026-02-29"),false);
 assert.equal(api.validDate("2026-12-32"),false);
 assert.equal(api.validDate("2026-00-01"),false);
 assert.equal(api.validDate("2026-12-01T00:00:00Z"),false);
 assert.equal(api.monthDays(2028,1).filter(Boolean).length,29);
 const dec=api.monthDays(2026,11);
 assert.equal(dec.filter(Boolean).length,31);
 assert.equal(dec.filter(Boolean)[0],"2026-12-01");
 assert.equal(dec.length,32,"December 2026 starts on Tuesday with one Monday spacer");
});
test("opening several times in a day counts as exactly one visit, preserving XP and lessons",()=>{
 const h=harness({done:[1,2],xp:250,visitDays:[],visitTrackingStart:""});
 h.state.visitDays=[];h.state.visitTrackingStart="";h.ctx.saves=0;
 const today=new Date(2026,11,7,9),again=new Date(2026,11,7,23),tomorrow=new Date(2026,11,8,8);
 assert.equal(h.api.recordVisit(today),true);
 assert.equal(h.api.recordVisit(again),false);
 assert.equal(h.state.visitDays.length,1);
 assert.equal(h.ctx.saves,1);
 assert.equal(h.api.recordVisit(tomorrow),true);
 assert.equal(h.state.visitDays.length,2);
 assert.equal(h.state.visitTrackingStart,"2026-12-07");
 assert.equal(h.state.xp,250);
 assert.deepEqual(h.state.done,[1,2]);
});
test("30-day counts and login streak use only actual recorded opens, not XP",()=>{
 const h=harness({activity:[{date:"2025-09-21",xp:20}],lastDate:"2024-01-03",streak:300});
 const visits=["2026-12-01","2026-12-05","2026-12-06","2026-12-07","2026-11-01"];
 const s=h.api.stats({visitDays:visits,visitTrackingStart:"2026-11-01"},new Date(2026,11,7,14));
 assert.equal(s.total,5);assert.equal(s.month,4);
 assert.equal(s.recent,4);
 assert.equal(s.streak,3);
 assert.equal(h.api.stats({visitDays:[],visitTrackingStart:""},new Date(2026,11,7)).total,0);
});
test("calendar keeps tracking start honest; old XP history is not backfilled as a visit",()=>{
 const h=harness({visitDays:[],visitTrackingStart:"",activity:[{date:"2025-01-01",xp:20}]},true);
 const data=h.api.stats(h.state);
 assert.equal(data.total,1);
 assert.equal(h.state.visitTrackingStart,h.api.dateKey(new Date()));
 assert.equal(h.state.visitDays.includes("2025-01-01"),false);
 const labels=h.get("#profileVisitTrackingNote").textContent;
 assert.match(labels,/История до этой даты неизвестна/);
 const days=h.get("#profileVisitGrid").children.filter(x=>x.dataset.visitDate);
 assert.ok(days.some(x=>x.attributes["aria-current"]==="date"&&x.attributes["aria-label"].includes("Открывал приложение")));
 assert.ok(days.some(x=>x.attributes["aria-label"].includes("До начала учёта"))||new Date().getDate()===1);
});
test("month navigation, date selection and month boundary do not manufacture future visits",()=>{
 const h=harness({},true),now=new Date();
 const grid=h.get("#profileVisitGrid"),next=h.get("#profileVisitNext"),prev=h.get("#profileVisitPrev");
 assert.equal(next.disabled,true);
 assert.equal(grid.children.filter(x=>x.dataset.visitDate).length,new Date(now.getFullYear(),now.getMonth()+1,0).getDate());
 prev.events.click();
 assert.equal(next.disabled,false);
 const previousDay=grid.children.find(x=>x.dataset.visitDate);
 previousDay.events.click();
 assert.ok(h.get("#profileVisitSelected").textContent.includes(h.api.dateKey(new Date(now.getFullYear(),now.getMonth()-1,1,12)).slice(0,4)));
 assert.equal(h.state.visitDays.length,1);
 next.events.click();assert.equal(next.disabled,true);
 assert.equal(h.state.visitDays.length,1);
});
test("rollback toggle restores classic profile but keeps visit history and stored progress",()=>{
 const h=harness({visitDays:["2026-12-01"],xp:91},true),before=h.state.visitDays.slice();
 const button=h.get("#profileVisitToggle"),pane=h.get("#profileVisitBody"),notice=h.get("#profileVisitHidden");
 button.events.click();
 assert.equal(h.api.visible(),false);
 assert.equal(pane.hidden,true);assert.equal(notice.hidden,false);
 assert.equal(h.store.get("n5quest-activity-calendar-visible"),"0");
 assert.deepEqual(h.state.visitDays,before);
 assert.equal(h.state.xp,91);
 button.events.click();
 assert.equal(h.api.visible(),true);assert.equal(pane.hidden,false);
 assert.deepEqual(h.state.visitDays,before);
 assert.equal(h.store.get("n5quest-activity-calendar-visible"),"1");
});
test("existing Cloud Sync merges valid unique visit dates from multiple devices",()=>{
 const start=cloud.indexOf("function mergeProgress(localData, cloudData) {");
 const end=cloud.indexOf("function refreshApp()",start);
 assert.ok(start>=0&&end>start);
 const local={xp:100,done:[1],visitDays:["2026-12-01","2026-12-07","2026-02-30"],visitTrackingStart:"2026-12-01"};
 const remote={xp:150,done:[2],visitDays:["2026-12-07","2026-12-06","malformed"],visitTrackingStart:"2026-12-06"};
 const context={local,remote,Date,JSON,Math};
 vm.createContext(context);vm.runInContext(cloud.slice(start,end)+"; result=mergeProgress(local,remote);",context);
 assert.deepEqual(JSON.parse(JSON.stringify(context.result.visitDays)),["2026-12-01","2026-12-06","2026-12-07"]);
 assert.equal(context.result.visitTrackingStart,"2026-12-01");
 assert.equal(context.result.xp,150);
 assert.deepEqual(JSON.parse(JSON.stringify(context.result.done)),[1,2]);
});
test("profile calendar UI is removed while actual visit tracking and offline data are preserved",()=>{
 for(const id of ["profileVisitCalendar","profileVisitToggle","profileVisitBody","profileVisitTotal","profileVisitMonth","profileVisitRecent","profileVisitStreak","profileVisitPrev","profileVisitNext","profileVisitGrid","profileVisitSelected","profileVisitTrackingNote"]){
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,0,id);
 }
 assert.match(source,/en:\{/);assert.match(source,/ja:\{/);assert.match(source,/ru:\{/);
 assert.ok(!html.includes('aria-controls="profileVisitBody"'));assert.ok(html.includes('id="n5AnalyticsCalendar"'));
 assert.match(css,/:focus-visible/);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(css,/data-theme="dark"/);
 assert.match(css,/overflow-x:auto/);
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 for(const asset of ["./js/profile-visit-calendar.js","./css/profile-visit-calendar.css"])assert.ok(sw.includes('"'+asset+'"'));
 assert.ok(html.indexOf('src="js/profile-visit-calendar.js"')>html.indexOf('src="js/cloud-sync.js"'));
 assert.match(app,/state\.visitDays=Array\.isArray\(state\.visitDays\)/);
 assert.match(profile,/n5QuestVisitCalendar\?\.render\(\)/);
 assert.doesNotMatch(source,/state\.activity\s*=|state\.xp\s*=|state\.reviewCards\s*=/);
});
