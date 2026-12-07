"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const context={window:{}};vm.runInNewContext(read("js/n5-srs.js"),context);const s=context.window.n5QuestSRS;
const now=new Date(2026,11,7,12).getTime();
test("adaptive ratings preserve legacy due dates until reviewed and schedule in increasing order",()=>{
 const old={interval:10,repetitions:4,dueAt:now,lastReviewed:now-10*s.DAY};
 const ratings=["again","hard","good","easy"].map(r=>s.schedule(old,r,now));
 assert.equal(old.interval,10);assert.equal(old.dueAt,now);
 assert.equal(ratings[0].dueAt,now+10*s.MINUTE);assert.equal(ratings[0].lapses,1);assert.equal(ratings[0].streak,0);
 assert.ok(ratings.every((x,i)=>!i||x.dueAt>ratings[i-1].dueAt));
 assert.ok(ratings[0].ease<ratings[1].ease&&ratings[3].ease>ratings[2].ease);
 assert.equal(s.schedule({interval:180,ease:3},"easy",now).interval,180);
 assert.throws(()=>s.schedule(old,"fake",now));
});
test("new word and kanji IDs differ and share an actual daily new-card budget across sessions",()=>{
 const words=Array.from({length:20},(_,i)=>({id:"w"+i,kind:"vocab"})),kanji=Array.from({length:20},(_,i)=>({id:s.cardId("kanji","k"+i),kind:"kanji"}));
 assert.notEqual(s.cardId("kanji","水"),s.cardId("vocab","水"));
 const deck=[...words,...kanji],cards={};
 const first=s.queue(deck,cards,"all",now);assert.equal(first.cards.length,10);assert.equal(first.cards.filter(w=>w.kind==="kanji").length,5);
 for(const w of first.cards)cards[w.id]=s.schedule(undefined,"good",now);
 assert.equal(s.queue(deck,cards,"all",now).fresh,0);
 assert.equal(s.queue(deck,cards,"vocab",now).fresh,0);
 assert.equal(s.queue(deck,cards,"kanji",now).fresh,0);
 assert.equal(s.queue(deck,cards,"all",now+s.DAY).fresh,10);
 assert.equal(s.queue(deck,cards,"all",now).introduced,10);
});
test("forgotten due cards first, overdue next, session bounded, no early future cards",()=>{
 const words=Array.from({length:40},(_,i)=>({id:"w"+i,kind:"vocab"})),cards={};
 for(let i=0;i<35;i++)cards["w"+i]={dueAt:now-i*1000,interval:3,repetitions:1};
 cards.w0.lastRating="again";cards.w0.lapses=3;cards.w35={dueAt:now+s.DAY};
 const q=s.queue(words,cards,"all",now);
 assert.equal(q.due,35);assert.equal(q.cards.length,30);assert.equal(q.cards[0].id,"w0");assert.equal(q.fresh,0);
 assert.ok(!q.cards.some(w=>w.id==="w35"));assert.equal(q.forgotten,1);
});
test("legacy cards are not reset or counted as newly introduced; a repeat rating preserves introduction day",()=>{
 const old={interval:3,repetitions:1,lastReviewed:now-s.DAY,dueAt:now};
 const c=s.schedule(old,"good",now);assert.equal(c.firstReviewedDay,null);assert.equal(c.repetitions,2);
 const n=s.schedule(undefined,"again",now),again=s.schedule(n,"good",now+10*s.MINUTE);
 assert.equal(n.firstReviewedDay,s.localDay(now));assert.equal(again.firstReviewedDay,n.firstReviewedDay);
 assert.equal(s.queue([{id:"old"},{id:"new"}],{old:c,new:again},"all",now).introduced,1);
});
test("SRS assets load before app and new review modes use stable persisted cards",()=>{
 const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js");
 assert.ok(html.indexOf('src="js/n5-srs.js"')<html.indexOf('src="js/app.js"'));
 assert.ok(sw.includes('"./js/n5-srs.js"'));
 assert.match(html,/id="reviewMode"/);assert.match(app,/state\.reviewCards\[w\.id\]=window\.n5QuestSRS\.schedule/);
 assert.match(app,/s\.revealed\?\x60<div class="flash-reading"/);
 assert.match(read("js/cloud-sync.js"),/merged\.reviewCards/);
});
