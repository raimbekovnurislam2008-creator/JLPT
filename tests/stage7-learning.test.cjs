"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"../www");
const src=fs.readFileSync(path.join(root,"js/stage7-learning.js"),"utf8");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const app=fs.readFileSync(path.join(root,"js/app.js"),"utf8");
const cloud=fs.readFileSync(path.join(root,"js/cloud-sync.js"),"utf8");
const css=fs.readFileSync(path.join(root,"css/stage7-learning.css"),"utf8");
function harness(){
 const data={xp:0,stage7:{}},events=[],dom={};
 function node(tag){
  return {
   tag,id:"",className:"",dataset:{},innerHTML:"",open:false,handlers:{},
   addEventListener(name,fn){this.handlers[name]=fn;},
   querySelectorAll(){return [];},
   insertAdjacentHTML(position,markup){this.innerHTML+=markup;},
   querySelector(sel){
    if(this===dom.dialog && sel===".st7-dialog-body")return dom.dialogBody;
    if(sel.startsWith("[data-st7-slot=")||sel.startsWith("[data-st7-word="))return {};
    return null;
   },
   setAttribute(){},
   showModal(){this.open=true;},
   close(){this.open=false;},
   parentNode:{insertBefore(v){dom.sentenceRoot=v;}}
  };
 }
 dom.list=node("div");dom.list.parentNode={insertBefore(v){dom.course=v;}};
 dom.lesson=node("div");
 dom.lesson.querySelector=sel=>{
  if(sel==="#st7Sentence")return dom.sentenceRoot||null;
  if(sel===".lesson-check")return {closest:()=>({parentNode:{insertBefore(v){dom.sentenceRoot=v;}}})};
  return null;
 };
 const document={
  body:{appendChild(v){dom.dialog=v;}},
  querySelector(sel){
   if(sel==="#lessonList")return dom.list;
   if(sel==="#st7Beginner")return dom.course||null;
   if(sel==="#lessonContent")return dom.lesson;
   if(sel==="#st7Sentence")return dom.sentenceRoot||null;
   if(sel==="#st7KanaDialog")return dom.dialog||null;
   return null;
  },
  createElement(tag){
   const e=node(tag);
   if(tag==="dialog"){dom.dialog=e;dom.dialogBody=node("div");}
   return e;
  }
 };
 const ctx={document,window:{matchMedia:()=>({matches:true})},state:data,
    currentLang:()=>"ru",addXP:(points,title)=>{data.xp+=points;events.push({points,title})},
    save:()=>{events.push({saved:true});},speak:()=>{},
    console,Math};
 vm.runInNewContext(src,ctx,{filename:"stage7-learning.js"});
 return {api:ctx.window.n5QuestStage7,ctx,dom,data,events};
}
function click(root,dataset){
 const button={dataset};
 root.handlers.click({target:{closest:()=>button}});
}
test("stage 7 has a real zero-to-N5 path with 92 basic and 116 supplemental kana and 40 original sentences",()=>{
 const h=harness();
 assert.equal(h.api.letters.length,208);
 assert.equal(h.api.starterGroups.length,22);
 assert.equal(new Set(h.api.letters.map(x=>x.glyph)).size,208);
 assert.equal(h.api.starterGroups.reduce((n,g)=>n+g.items.length,0),208);
 assert.equal(Object.keys(h.api.sentenceSets).length,20);
 for(let i=1;i<=20;i++){
  assert.equal(h.api.sentenceSets[i].length,2);
  for(const phrase of h.api.sentenceSets[i]){
   assert.ok(phrase.tokens.length>=3&&phrase.tokens.length<=8);
   assert.ok(phrase.explain.length>12);
   assert.ok(phrase.ru.length>7);
   assert.equal(h.api.validSentence(phrase,phrase.tokens.map((_,i)=>i)),true);
   assert.equal(h.api.validSentence(phrase,[0]),false);
  }
 }
 assert.match(h.dom.course.innerHTML,/Путь с нуля/);
});
test("sentence chips fill and unfill answer slots and reward XP only on the first full lesson completion",()=>{
 const h=harness();h.api.mountLesson(1);
 assert.match(h.dom.sentenceRoot.innerHTML,/st7-answer-slots/);
 assert.match(h.dom.sentenceRoot.innerHTML,/data-st7-word/);
 for(const idx of [0,1,2,3])click(h.dom.sentenceRoot,{st7Word:String(idx)});
 assert.equal(h.api.getCurrentSentence().answer.length,4);
 click(h.dom.sentenceRoot,{st7Slot:"1"});
 assert.equal(h.api.getCurrentSentence().answer.length,3);
 click(h.dom.sentenceRoot,{st7Word:"1"});
 // A misplaced token must not complete a sentence.
 assert.equal(h.api.getCurrentSentence().answer.length,4);
 click(h.dom.sentenceRoot,{st7SentenceAction:"check"});
 assert.equal(h.data.xp,0);
 click(h.dom.sentenceRoot,{st7SentenceAction:"reset"});
 for(const idx of [0,1,2,3])click(h.dom.sentenceRoot,{st7Word:String(idx)});
 click(h.dom.sentenceRoot,{st7SentenceAction:"check"});
 assert.equal(h.data.xp,0,"First of two sentences does not prematurely grant XP");
 click(h.dom.sentenceRoot,{st7SentenceAction:"next"});
 assert.equal(h.api.getCurrentSentence().index,1);
 assert.equal(h.api.getCurrentSentence().passed,false);
 for(const idx of [0,1,2,3])click(h.dom.sentenceRoot,{st7Word:String(idx)});
 click(h.dom.sentenceRoot,{st7SentenceAction:"check"});
 assert.equal(h.data.xp,8);
 assert.equal(h.data.stage7.sentenceDone.length,1);
 h.api.mountLesson(1);
 for(const idx of [0,1,2,3])click(h.dom.sentenceRoot,{st7Word:String(idx)});
 click(h.dom.sentenceRoot,{st7SentenceAction:"check"});
 click(h.dom.sentenceRoot,{st7SentenceAction:"next"});
 for(const idx of [0,1,2,3])click(h.dom.sentenceRoot,{st7Word:String(idx)});
 click(h.dom.sentenceRoot,{st7SentenceAction:"check"});
 assert.equal(h.data.xp,8,"Replay cannot farm additional XP");
});
test("beginner kana practices explain first, then test correct readings and save completion",()=>{
 const h=harness();
 h.api.openKana(0);
 assert.equal(h.dom.dialog.open,true);
 assert.match(h.dom.dialogBody.innerHTML,/st7-kana-study/);
 click(h.dom.dialog,{st7Action:"start"});
 const n=h.api.starterGroups[0].items.length;
 for(let k=0;k<n;k++){
  const markup=h.dom.dialogBody.innerHTML;
  const symbol=markup.match(/class="st7-kana-symbol" lang="ja">([^<]+)/)?.[1];
  assert.ok(symbol,"No current kana question");
  const correct=h.api.starterGroups[0].items.find(x=>x.glyph===symbol).reading;
  const options=[...markup.matchAll(/data-st7-choice="(\d+)"[^>]*>([^<]+)<\/button>/g)];
  const answer=options.find(x=>x[2]===correct);
  assert.ok(answer,"Correct reading not among options");
  click(h.dom.dialog,{st7Action:"choose",st7Choice:answer[1]});
  click(h.dom.dialog,{st7Action:"next"});
 }
 assert.equal(h.data.stage7.kanaDone.length,1);
 assert.equal(h.data.xp,12);
 h.api.openKana(0);click(h.dom.dialog,{st7Action:"start"});
 for(let k=0;k<n;k++){
  const markup=h.dom.dialogBody.innerHTML;
  const symbol=markup.match(/class="st7-kana-symbol" lang="ja">([^<]+)/)?.[1];
  const correct=h.api.starterGroups[0].items.find(x=>x.glyph===symbol).reading;
  const answer=[...markup.matchAll(/data-st7-choice="(\d+)"[^>]*>([^<]+)<\/button>/g)].find(x=>x[2]===correct);
  click(h.dom.dialog,{st7Action:"choose",st7Choice:answer[1]});click(h.dom.dialog,{st7Action:"next"});
 }
 assert.equal(h.data.xp,12);
});
test("website, Android cache and cloud merging include new exercises",()=>{
 assert.ok(html.indexOf('href="css/stage7-learning.css"')>html.indexOf('href="css/theme-sunset-torii.css"'));
 assert.ok(html.indexOf('src="js/stage7-learning.js"')>html.indexOf('src="js/app.js"'));
 assert.match(sw,/"\.\/js\/stage7-learning\.js"/);
 assert.match(sw,/"\.\/css\/stage7-learning\.css"/);
 assert.match(app,/window\.n5QuestStage7\?\.mountLesson\(id\)/);
 assert.match(app,/window\.n5QuestStage7\?\.mountCourse\(\)/);
 assert.match(cloud,/merged\.stage7/);
 assert.match(cloud,/sentenceDone:union/);
 assert.match(cloud,/kanaDone:union/);
 assert.match(css,/prefers-reduced-motion/);
 assert.match(src,/clone\.animate\(/);
 assert.match(src,/data-st7-slot/);
});

test("readiness checks kana, 20 lessons and repeated practice exams without promising a pass",()=>{
 const h=harness();
 let m=h.api.milestones(h.data);
 assert.equal(m.next,"kana");
 assert.equal(m.ready,false);
 h.data.stage7.kanaDone=h.api.starterGroups.map(g=>g.id);
 m=h.api.milestones(h.data);
 assert.equal(m.next,"lesson");
 h.data.done=Array.from({length:20},(_,i)=>i+1);
 m=h.api.milestones(h.data);
 assert.equal(m.next,"mock");
 h.data.examHistory=[{examType:"jlpt",total:25,pct:81},{examType:"jlpt",total:25,pct:88}];
 m=h.api.milestones(h.data);
 assert.equal(m.goodMocks,2);
 assert.equal(m.next,"review");
 assert.equal(m.ready,true);
 assert.match(h.dom.course.innerHTML,/JLPT N5/);
 assert.match(src,/не официальный прогноз балла/);
});

test("all 208 kana cards play Japanese sounds; quiz replays only after answering",()=>{
 const h=harness(),heard=[];h.ctx.speak=text=>heard.push(text);
 for(let i=0;i<h.api.starterGroups.length;i++){
  h.api.openKana(i);const group=h.api.starterGroups[i];
  for(const item of group.items){
   assert.ok(h.dom.dialogBody.innerHTML.includes('data-st7-sound="'+item.glyph+'"'));
   click(h.dom.dialog,{st7Action:"sound",st7Sound:item.glyph});
   assert.equal(heard.at(-1),h.api.kanaSoundText(item.glyph));
  }
 }
 assert.equal(heard.length,208);
 assert.equal(h.api.kanaSoundText("を"),"お");assert.equal(h.api.kanaSoundText("ヅ"),"ズ");
 assert.equal(h.api.playKana("invalid"),false);assert.equal(heard.length,208);
 h.api.openKana(0);click(h.dom.dialog,{st7Action:"start"});
 assert.doesNotMatch(h.dom.dialogBody.innerHTML,/st7-kana-replay/);
 const glyph=h.dom.dialogBody.innerHTML.match(/class="st7-kana-symbol" lang="ja">([^<]+)/)[1];
 click(h.dom.dialog,{st7Action:"choose",st7Choice:"0"});
 assert.equal(heard.at(-1),h.api.kanaSoundText(glyph));assert.match(h.dom.dialogBody.innerHTML,/st7-kana-replay/);
 click(h.dom.dialog,{st7Action:"sound",st7Sound:glyph});assert.equal(heard.length,210);
 assert.equal(h.data.xp,0);
});
