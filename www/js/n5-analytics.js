/* Study analytics: actual post-update events, local calendar dates,
 * per-installation monotonic counters; cross-device merge is idempotent.
 * App visits and suggested plan minutes are NOT study activity or study time. */
(function(){"use strict";
const DAY=86400000,KEEP=84,SKILLS=["vocab","kanji","grammar","reading","listening","mixed"],KINDS=["review","lesson","writing","dialogue"],FIELDS=[...KINDS,...SKILLS.flatMap(k=>[k+"Ok",k+"Miss"])],CAP=100000;
const count=n=>Number.isFinite(Number(n))?Math.max(0,Math.min(CAP,Math.floor(Number(n)))):0;
function day(now=Date.now()){const d=new Date(now);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function ordinal(value){if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const [y,m,d]=value.split("-").map(Number),date=new Date(Date.UTC(y,m-1,d));return y>=2000&&y<=9999&&date.toISOString().slice(0,10)===value?Math.floor(date.getTime()/DAY):null;}
const iso=n=>new Date(n*DAY).toISOString().slice(0,10);
const validDevice=id=>typeof id==="string"&&/^[a-z0-9-]{8,64}$/.test(id);
function cleanCounters(value){const out={};for(const k of FIELDS){const n=count(value?.[k]);if(n)out[k]=n;}return out;}
function normalize(value,now=Date.now()){
 const end=ordinal(day(now)),first=ordinal(value?.start),days={};
 for(const [date,devices] of Object.entries(value?.days||{})){
  const n=ordinal(date);if(n===null||n>end||n<end-KEEP+1||!devices||typeof devices!=="object")continue;
  const valid=Object.entries(devices).filter(([id])=>validDevice(id)).sort(([a],[b])=>a.localeCompare(b)).slice(0,32);
  const clean=Object.fromEntries(valid.map(([id,c])=>[id,cleanCounters(c)]).filter(([,c])=>Object.keys(c).length));
  if(Object.keys(clean).length)days[date]=clean;
 }
 const start=[first!==null&&first<=end?value.start:null,...Object.keys(days)].filter(Boolean).sort()[0]||"";
 return {start,days};
}
function merge(a,b,now=Date.now()){
 const l=normalize(a,now),r=normalize(b,now),days={};
 for(const date of new Set([...Object.keys(l.days),...Object.keys(r.days)])){
  const x=l.days[date]||{},y=r.days[date]||{},row={};
  for(const id of new Set([...Object.keys(x),...Object.keys(y)])){
   row[id]=Object.fromEntries(FIELDS.map(k=>[k,Math.max(count(x[id]?.[k]),count(y[id]?.[k]))]).filter(([,v])=>v));
  }days[date]=row;
 }
 return normalize({start:[l.start,r.start].filter(Boolean).sort()[0]||"",days},now);
}
let volatileId="";
function device(){
 if(volatileId)return volatileId;
 try{const key="n5quest-analytics-device",old=localStorage.getItem(key);if(validDevice(old))return volatileId=old;
 const id=typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():"device-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12);localStorage.setItem(key,id);return volatileId=id;
 }catch{return volatileId="device-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,12);}
}
function track(progress,kind,{skill="mixed",correct=false,now=Date.now(),id=device()}={}){
 if(!progress||!validDevice(id))return false;
 const field=kind==="answer"?(SKILLS.includes(skill)?skill:"mixed")+(correct?"Ok":"Miss"):KINDS.includes(kind)?kind:null;if(!field)return false;
 const s=day(now),data=normalize(progress.studyAnalytics,now),row=data.days[s]||(data.days[s]={});
 if(!row[id]&&Object.keys(row).length>=32)return false;
 const c=row[id]||(row[id]={});c[field]=Math.min(CAP,count(c[field])+1);
 data.start=[data.start,s].filter(Boolean).sort()[0];progress.studyAnalytics=data;return true;
}
function sum(devices){
 const out=Object.fromEntries(FIELDS.map(k=>[k,0]));
 for(const c of Object.values(devices||{}))for(const k of FIELDS)out[k]+=count(c?.[k]);
 return out;
}
function metrics(c){
 const correct=SKILLS.reduce((n,k)=>n+c[k+"Ok"],0),attempts=correct+SKILLS.reduce((n,k)=>n+c[k+"Miss"],0);
 const actions=attempts+KINDS.reduce((n,k)=>n+c[k],0);
 return {attempts,correct,accuracy:attempts?Math.round(correct*100/attempts):null,actions,review:c.review,lesson:c.lesson,writing:c.writing,dialogue:c.dialogue};
}
function range(data,start,end){
 const totals=Object.fromEntries(FIELDS.map(k=>[k,0]));let active=0,known=0;
 const first=ordinal(data.start);
 for(let i=start;i<=end;i++){
  if(first===null||i<first)continue;known++;const c=sum(data.days[iso(i)]);
  if(metrics(c).actions)active++;for(const k of FIELDS)totals[k]+=c[k];
 }
 return {...metrics(totals),active,known,counters:totals};
}
function snapshot(progress,now=Date.now(),span=7){
 const data=normalize(progress?.studyAnalytics,now),end=ordinal(day(now)),first=ordinal(data.start),period=span===28?28:7,begin=end-period+1,days=[];
 for(let i=begin;i<=end;i++){const date=iso(i),known=first!==null&&i>=first;days.push({date,known,...metrics(sum(data.days[date]))});}
 const current=range(data,begin,end),previous=range(data,begin-period,begin-1);
 const skills=SKILLS.slice(0,5).map(skill=>{const correct=current.counters[skill+"Ok"],attempts=correct+current.counters[skill+"Miss"];return {skill,correct,attempts,accuracy:attempts?Math.round(correct*100/attempts):null};});
 const weak=skills.filter(s=>s.attempts>=5).sort((a,b)=>a.accuracy-b.accuracy||b.attempts-a.attempts)[0]||null;
 const missing=skills.filter(s=>s.attempts<5).map(s=>s.skill);
 const reviewCards=Object.values(progress?.reviewCards||{}).filter(c=>c&&typeof c==="object");
 const memory={seen:reviewCards.length,mastered:reviewCards.filter(c=>Number(c.interval)>=21&&Number(c.streak)>=3).length,due:reviewCards.filter(c=>Number(c.dueAt)<=now).length};
 const exam={};
 for(const type of ["jlpt","nat"]){
  const list=(Array.isArray(progress?.examHistory)?progress.examHistory:[]).filter(r=>r?.examType===type&&!r.timedOut&&Number(r.total)===67&&Number.isFinite(Number(r.score))&&Number(r.score)>=0&&Number(r.score)<=67)
   .filter(r=>["vocab","kanji","grammar","reading","listening"].every(k=>r.sections?.[k]?.total>0&&Number(r.sections[k].answered)===Number(r.sections[k].total)))
   .map(r=>({at:Number(r.completedAt)||Date.parse(r.date)||0,score:Number(r.score),total:67,variant:Number(r.variant)||1})).filter(r=>r.at>0&&r.at<=now);
  exam[type]=[...new Map(list.map(r=>[[r.at,r.variant,r.score].join("|"),r])).values()].sort((a,b)=>a.at-b.at).slice(-8);
 }
 return {start:data.start,period,days,current,previous,comparable:current.known===period&&previous.known===period,skills,weak,missing,memory,exam};
}
window.n5QuestAnalytics=Object.freeze({day,ordinal,normalize,merge,track,snapshot,SKILLS,KEEP});
})();
