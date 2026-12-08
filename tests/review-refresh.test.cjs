"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const app=read("js/app.js"),html=read("index.html");
test("review overview counts only real words and caps today's new cards",()=>{
 const code=app.slice(app.indexOf("function reviewLang()"),app.indexOf("function closeReview()"));
 const nodes=new Map();
 const node=()=>({hidden:false,style:{},setAttribute(){},querySelector(){return node()}});
 const words=Array.from({length:15},(_,i)=>["word"+i,"reading","meaning"]);
 const state={reviewCards:{word0:{dueAt:0},word1:{dueAt:Date.now()+86400000}}};
 const context={lessons:[{words}],extraVocab:[],state,localizedMeaning:(_,m)=>m,reviewTranslations:{ru:{}},document:{querySelectorAll:()=>[]},$:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)}};
 context.$("#language").value="ru";
 vm.createContext(context);context.window={};vm.runInContext(read("js/n5-srs.js"),context);vm.runInContext(code,context);
 const stats=vm.runInContext("reviewOverviewStats()",context);
 assert.deepEqual({...stats},{due:1,fresh:10,scheduled:1,seen:2,total:15});
 assert.equal(vm.runInContext("dueReviewWords().length",context),11);
});
test("dashboard and audio are wired and cached",()=>{
 for(const id of ["reviewOverview","reviewDueKnown","reviewNew","reviewScheduled","reviewVocabProgress","reviewSession"])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.match(app,/id="reviewReadingAudio"/);
 assert.match(app,/n5QuestReadingAudio\?\.mount\(host,w.jp,w.reading\)/);
 assert.match(app,/b.onclick=speakReviewWord/);
 assert.match(app,/s\.earnedXP/);
 assert.match(read("sw.js"),/review-refresh\.css/);
 assert.match(read("css/review-refresh.css"),/html\[data-theme="dark"\]/);
});
