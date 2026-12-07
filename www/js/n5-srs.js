/* N5 Quest SRS v2: deterministic, adaptive intervals; no network or storage access.
 * Legacy word keys and due dates remain unchanged until the next rated review.
 * Kanji use a separate namespace. Daily new limit is shared across modes.
 */
(function(){"use strict";
const DAY=86400000,MINUTE=60000,NEW_LIMIT=10,SESSION_LIMIT=30,MAX_INTERVAL=180;
const number=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function localDay(now=Date.now()){const d=new Date(now);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");}
function normal(card){
 const c=card&&typeof card==="object"?card:{};
 return {...c,interval:clamp(number(c.interval),0,MAX_INTERVAL),repetitions:Math.max(0,Math.floor(number(c.repetitions))),dueAt:Math.max(0,number(c.dueAt)),lastReviewed:Math.max(0,number(c.lastReviewed)),ease:clamp(number(c.ease,2.3),1.3,3),lapses:Math.max(0,Math.floor(number(c.lapses))),streak:Math.max(0,Math.floor(number(c.streak,c.interval>0?1:0)))};
}
function schedule(card,rating,now=Date.now()){
 if(!["again","hard","good","easy"].includes(rating))throw Error("Invalid SRS rating");
 const c=normal(card);let interval,ease=c.ease,lapses=c.lapses,streak=c.streak;
 if(rating==="again"){interval=10/1440;ease-=.2;lapses++;streak=0;}
 else if(rating==="hard"){interval=c.interval>=1?Math.max(1,c.interval*1.2):1;ease-=.12;streak++;}
 else if(rating==="good"){interval=c.interval>=1?Math.max(c.interval+1,c.interval*c.ease):1;streak++;}
 else {interval=c.interval>=1?Math.max(c.interval+2,c.interval*(c.ease+.45)):4;ease+=.1;streak++;}
 if(interval>=1)interval=Math.round(interval);
 interval=clamp(interval,10/1440,MAX_INTERVAL);
 return {...c,version:2,interval,ease:clamp(ease,1.3,3),lapses,streak,repetitions:c.repetitions+1,dueAt:now+Math.round(interval*DAY),lastReviewed:now,firstReviewedDay:card?(c.firstReviewedDay||null):localDay(now),lastRating:rating};
}
function cardId(kind,jp){return kind==="kanji"?"kanji:"+jp:jp;}
function queue(words,cards,mode="all",now=Date.now(),limit=NEW_LIMIT,prefs={}){
 const source=cards||{},day=localDay(now),seenIds=new Set();
 const selected=(Array.isArray(words)?words:[]).filter(w=>w&&typeof w.id==="string"&&!seenIds.has(w.id)&&(mode==="all"||(w.kind||"vocab")===mode)&&(seenIds.add(w.id),true));
 const introduced=Object.values(source).filter(c=>c?.firstReviewedDay===day).length;
 const remaining=Math.max(0,clamp(Math.floor(number(limit,NEW_LIMIT)),0,50)-introduced);
 const due=[],fresh=[];let scheduled=0,seen=0,mastered=0,forgotten=0;
 for(const w of selected){
  const c=source[w.id];
  if(!c){fresh.push(w);continue;}
  seen++;const n=normal(c);if(n.interval>=21&&n.streak>=3)mastered++;
  if(n.lastRating==="again")forgotten++;
  if(n.dueAt<=now)due.push(w);else scheduled++;
 }
 due.sort((a,b)=>{const x=normal(source[a.id]),y=normal(source[b.id]);return Number(y.lastRating==="again")-Number(x.lastRating==="again")||x.dueAt-y.dueAt||y.lapses-x.lapses||a.id.localeCompare(b.id);});
 const next=due.slice(0,SESSION_LIMIT),freshCount=Math.min(fresh.length,remaining,SESSION_LIMIT-next.length);
 // Mix vocabulary and kanji among new cards, avoiding a words-only prefix.
 const pinned=fresh.filter(w=>prefs?.[w.id]?.pinned===true),ordinary=fresh.filter(w=>prefs?.[w.id]?.pinned!==true);
 const v=ordinary.filter(w=>w.kind!=="kanji"),k=ordinary.filter(w=>w.kind==="kanji"),ordered=[...pinned];
 for(let i=0;i<Math.max(v.length,k.length);i++){if(v[i])ordered.push(v[i]);if(k[i])ordered.push(k[i]);}
 return {cards:[...next,...ordered.slice(0,freshCount)],due:due.length,fresh:freshCount,scheduled,seen,total:selected.length,mastered,forgotten,introduced,remaining};
}
function label(interval,lang){
 const minutes=Math.round(interval*1440);
 if(interval<1)return minutes+(lang==="ja"?"分":lang==="en"?" min":" мин");
 return Math.round(interval)+(lang==="ja"?"日":lang==="en"?" d":" дн.");
}
window.n5QuestSRS=Object.freeze({DAY,MINUTE,NEW_LIMIT,SESSION_LIMIT,localDay,normal,schedule,cardId,queue,label});
})();
