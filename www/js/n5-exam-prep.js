/* N5 Quest: honest fresh-first question rotation and diagnostic session.
 * Local progress is backward compatible. Stored keys identify answered questions,
 * not items merely displayed on screen. No official exam pass prediction.
 */
(function(){"use strict";
const SKILLS=["vocab","kanji","grammar","reading","listening"];
const LIMIT=1200;
function hash(text){
 let h=2166136261>>>0;
 for(const ch of String(text))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
 return h.toString(36);
}
function key(question,section){
 const skill=String(section||question?.[6]?.section||"mixed");
 return hash(skill+"\u0001"+String(question?.[0]||""));
}
function seenFor(state,section){
 const v=state?.seenQuestions?.[section];
 return Array.isArray(v)?v.filter(x=>typeof x==="string").slice(-LIMIT):[];
}
function record(question,state,sectionOverride){
 if(!state||!Array.isArray(question))return false;
 const section=sectionOverride||question?.[6]?.section;
 if(!SKILLS.includes(section))return false;
 state.seenQuestions=state.seenQuestions&&typeof state.seenQuestions==="object"&&!Array.isArray(state.seenQuestions)?state.seenQuestions:{};
 const id=key(question,section),all=seenFor(state,section);
 if(all.includes(id))return false;
 state.seenQuestions[section]=[...all,id].slice(-LIMIT);
 return true;
}
function valid(q){
 return Array.isArray(q)&&Array.isArray(q[2])&&q[2].length===4&&new Set(q[2]).size===4&&q[2][q[3]]===q[1]&&typeof q[0]==="string";
}
function pick(pool,count,section,seen=[],offset=0){
 const used=new Set(),fresh=[],old=[],seenSet=new Set(Array.isArray(seen)?seen:[]);
 for(const q of Array.isArray(pool)?pool:[]){
  if(!valid(q))continue;
  const id=key(q,section);if(used.has(id))continue;
  used.add(id);
  const copy=[...q];copy[6]={...(q[6]||{}),section};
  if(seenSet.has(id))old.push(copy);else fresh.push(copy);
 }
 // Rotate each group; never repeat a question inside the same session.
 const rotate=(arr,n)=>arr.length?[...arr.slice(n%arr.length),...arr.slice(0,n%arr.length)]:[];
 const newer=rotate(fresh,Math.max(0,offset)),older=rotate(old,Math.max(0,offset));
 const chosen=[...newer,...older].slice(0,Math.max(0,count));
 return {questions:chosen,unseen:Math.min(count,fresh.length),reused:Math.max(0,chosen.length-Math.min(count,fresh.length)),poolSize:used.size};
}
function buildDiagnostic(pools,history={}){
 const sections={vocab:6,kanji:6,grammar:6,reading:6,listening:6};
 const questions=[],coverage={};
 for(const skill of SKILLS){
  const bank=Array.isArray(pools?.[skill])?pools[skill]:[];
  const selection=pick(bank,sections[skill],skill,history?.[skill]||[]);
  if(selection.questions.length!==sections[skill])throw Error("Not enough "+skill+" questions for 30-question diagnostic");
  questions.push(...selection.questions);
  coverage[skill]={unseen:selection.unseen,reused:selection.reused,poolSize:selection.poolSize};
 }
 return {questions,total:questions.length,seconds:45*60,coverage,counts:sections};
}
function coverage(questions,history={}){
 const counts={unseen:0,reused:0,bySkill:{}};
 for(const skill of SKILLS)counts.bySkill[skill]={unseen:0,reused:0};
 for(const question of questions||[]){
  const skill=question?.[6]?.section;
  if(!counts.bySkill[skill])continue;
  const seen=new Set(Array.isArray(history?.[skill])?history[skill]:[]);
  const novelty=seen.has(key(question,skill))?"reused":"unseen";
  counts[novelty]++;counts.bySkill[skill][novelty]++;
 }
 return counts;
}
function mergeSeen(a,b){
 const merged={};
 for(const skill of SKILLS){
  const x=Array.isArray(a?.[skill])?a[skill]:[];
  const y=Array.isArray(b?.[skill])?b[skill]:[];
  merged[skill]=[...new Set([...x,...y].filter(s=>typeof s==="string"&&s.length<40))].slice(-LIMIT);
 }
 return merged;
}
window.n5QuestExamPrep=Object.freeze({SKILLS,LIMIT,key,record,seenFor,pick,valid,buildDiagnostic,coverage,mergeSeen});
})();