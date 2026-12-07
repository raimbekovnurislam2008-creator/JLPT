/* Learning challenges: distinct real study events, local calendar days,
 * bounded history, union merge across devices. Rewards are cosmetic medals,
 * never bonus XP, and no inferred activity before this feature. */
(function(){"use strict";
const DAY=86400000,KEYS=["correct","review","lesson","dialogue","writing"],HISTORY=84,CAP=160;
const day=now=>{const d=new Date(now);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
function ordinal(s){if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const [y,m,d]=s.split("-").map(Number),v=new Date(Date.UTC(y,m-1,d));return y>=2000&&y<=9999&&v.toISOString().slice(0,10)===s?Math.floor(v.getTime()/DAY):null;}
function iso(n){return new Date(n*DAY).toISOString().slice(0,10);}
function weekStart(s){const n=ordinal(s);return n===null?null:iso(n-((n+3)%7+7)%7);}
function hash(value){let h=2166136261;for(const c of String(value)){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
function ids(values){return [...new Set((Array.isArray(values)?values:[]).filter(v=>typeof v==="string"&&/^[a-z0-9]{1,10}$/.test(v)))].sort().slice(0,CAP);}
function cleanEntry(e){return Object.fromEntries(KEYS.map(k=>[k,ids(e?.[k])]));}
function union(a,b){return ids([...ids(a),...ids(b)]);}
function normalize(value,now=Date.now()){
 const current=ordinal(day(now)),days={};
 for(const [s,e] of Object.entries(value?.days||{})){const n=ordinal(s);if(n!==null&&n<=current&&n>=current-HISTORY+1)days[s]=cleanEntry(e);}
 return {days,earned:{daily:value?.earned?.daily===true,weekly:value?.earned?.weekly===true}};
}
function metrics(entry){const e=cleanEntry(entry);return {correct:e.correct.length,review:e.review.length,sessions:e.lesson.length+e.dialogue.length,writing:e.writing.length};}
function dailyTasks(entry){const m=metrics(entry);return [{key:"correct",value:m.correct,target:10},{key:"review",value:m.review,target:5},{key:"sessions",value:m.sessions,target:1}];}
function weeklyTasks(days,start){
 const n=ordinal(start),entries=Object.entries(days).filter(([s])=>{const d=ordinal(s);return d!==null&&d>=n&&d<n+7;}).map(([,e])=>cleanEntry(e));
 const distinct=k=>new Set(entries.flatMap(e=>e[k])).size;
 return [{key:"days",value:entries.filter(e=>KEYS.some(k=>e[k].length)).length,target:4},{key:"correct",value:distinct("correct"),target:50},{key:"review",value:distinct("review"),target:20},{key:"dialogue",value:distinct("dialogue"),target:3}];
}
const complete=tasks=>tasks.every(t=>t.value>=t.target);
function medals(value){for(const [s,e] of Object.entries(value.days)){if(complete(dailyTasks(e)))value.earned.daily=true;if(complete(weeklyTasks(value.days,weekStart(s))))value.earned.weekly=true;}return value;}
function merge(a,b,now=Date.now()){
 const l=normalize(a,now),r=normalize(b,now),days={};
 for(const s of new Set([...Object.keys(l.days),...Object.keys(r.days)]))days[s]=Object.fromEntries(KEYS.map(k=>[k,union(l.days[s]?.[k],r.days[s]?.[k])]));
 return medals({days,earned:{daily:l.earned.daily||r.earned.daily,weekly:l.earned.weekly||r.earned.weekly}});
}
function record(progress,kind,id,now=Date.now()){
 if(!progress||!KEYS.includes(kind)||typeof id!=="string"||!id.trim())return false;
 const value=normalize(progress.challenges,now),s=day(now),e=value.days[s]||cleanEntry(null),key=hash(id);
 if(e[kind].includes(key))return false;
 if(e[kind].length>=CAP)return false;
 e[kind]=ids([...e[kind],key]);value.days[s]=e;
 progress.challenges=medals(value);return true;
}
function status(progress,now=Date.now()){
 const data=normalize(progress?.challenges,now),s=day(now),start=weekStart(s),daily=dailyTasks(data.days[s]),weekly=weeklyTasks(data.days,start),earned=medals(data).earned;
 const lessons=Array.isArray(progress?.done)?new Set(progress.done).size:0,reviewed=Object.keys(progress?.reviewCards||{}).length,dialogues=Object.values(progress?.dialogueBest||{}).filter(n=>Number.isInteger(n)&&n===3).length;
 const achievements=[{id:"first",icon:"🌸",done:lessons>=1},{id:"five",icon:"📚",done:lessons>=5},{id:"twenty",icon:"⛩️",done:lessons>=20},{id:"reviews",icon:"🪷",done:reviewed>=50},{id:"dialogues",icon:"💬",done:dialogues>=3},{id:"xp",icon:"✨",done:Number(progress?.xp)>=500},{id:"daily",icon:"🎐",done:earned.daily},{id:"weekly",icon:"🏆",done:earned.weekly}];
 return {day:s,weekStart:start,weekEnd:iso(ordinal(start)+6),daily,weekly,dailyDone:complete(daily),weeklyDone:complete(weekly),achievements};
}
function questionId(q,skill){return [skill,q?.[0],q?.[5]?.audio||q?.[5]?.passage||""].join("\u0001");}
window.n5QuestChallenges=Object.freeze({day,weekStart,normalize,merge,record,status,questionId});
})();
