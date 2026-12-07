"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const app=fs.readFileSync(path.join(root,"www/js/app.js"),"utf8");
const css=fs.readFileSync(path.join(root,"www/css/theme-sunset-torii.css"),"utf8");
const begin=app.indexOf("function kanjiEntry(");
const end=app.indexOf("let currentLessonId=",begin);
assert.ok(begin>=0&&end>begin,"Kanji popup source functions must be present");
const code=app.slice(begin,end);
function harness(){
 const nodes={},spoken=[];
 const dialog={
  open:false,attrs:{},dataset:{},
  setAttribute(name,value){this.attrs[name]=value;},
  showModal(){this.open=true;},
  close(){this.open=false;},
  addEventListener(){},
  querySelector(sel){
   if(sel==="#kanjiInfoReadingAudio")return nodes[sel]??={children:[],replaceChildren(){this.children=[];},appendChild(b){this.children.push(b);}};
   if(!nodes[sel])nodes[sel]=sel===".kanji-info-close"||sel==="#kanjiInfoSpeak"?
    {addEventListener(){},textContent:""}:{textContent:""};
   return nodes[sel];
  }
 };
 const context={
  extraKanji:[["日","にち / ひ","день / солнце"],["本","ほん","книга"]],
  stage3Kanji:[["魚","ぎょ / さかな","рыба"]],
  stage4KanjiHints:{"学":["がく・まなぶ","study","study"]},
  extraVocab:[],stage3Vocab:[],
  window:{n5QuestKanjiDictionary:{get:char=>char==="漢"?{reading:"かん",meaning:"китайский иероглиф"}:null}},
  lessons:[{words:[["日本","にほん · nihon","Япония"]]}],
  speak:(...args)=>spoken.push(args),
  localizedMeaning:(jp,ru)=>ru,
  currentLang:()=>"ru",
  document:{
   body:{appendChild(node){nodes.dialog=node;}},
   querySelector(sel){return sel==="#kanjiInfoDialog"?nodes.dialog:null;},
   createElement(tag){if(tag==="dialog")return dialog;assert.equal(tag,"button");return {setAttribute(){},addEventListener(name,fn){this[name]=fn;}};}
  }
 };
 vm.createContext(context);vm.runInContext(code,context);vm.runInContext(app.slice(app.indexOf("function spokenReadings("),app.indexOf("function speak(text,reading)")),context);
 return {context,dialog,nodes,spoken};
}
test("kanji characters become accessible clickable hints, hiragana stays plain text",()=>{
 const h=harness();
 const out=vm.runInContext('interactiveKanjiText("日本語をべんきょう")',h.context);
 assert.equal((out.match(/class="kanji-inline"/g)||[]).length,3);
 assert.match(out,/showKanjiInfo/);
 assert.match(out,/をべんきょう/);
});
test("clickable kanji dialog displays existing Japanese readings, meaning and word context",()=>{
 const h=harness();
 vm.runInContext('showKanjiInfo("日","日本")',h.context);
 assert.equal(h.dialog.open,true);
 assert.equal(h.nodes["#kanjiInfoTitle"].textContent,"日");
 assert.equal(h.nodes["#kanjiInfoReading"].textContent,"にち / ひ");
 assert.equal(h.nodes["#kanjiInfoMeaning"].textContent,"день / солнце");
 assert.match(h.nodes["#kanjiInfoContext"].textContent,/日本/);
 assert.equal(h.dialog.attrs["aria-labelledby"],"kanjiInfoTitle");
 const buttons=h.nodes["#kanjiInfoReadingAudio"].children;assert.equal(buttons.length,2);buttons[0].click();assert.deepEqual(h.spoken,[["日","にち"]]);
});
test("supplementary kanji have hiragana readings and unknown characters stay honest",()=>{
 const h=harness();
 vm.runInContext('showKanjiInfo("漢")',h.context);
 assert.equal(h.nodes["#kanjiInfoReading"].textContent,"かん");
 assert.equal(h.nodes["#kanjiInfoMeaning"].textContent,"китайский иероглиф");
 vm.runInContext('showKanjiInfo("龍")',h.context);
 assert.equal(h.nodes["#kanjiInfoReading"].textContent,"Пока нет в словаре");assert.equal(h.nodes["#kanjiInfoReadingAudio"].children.length,0);
});
test("Japanese inline links and modal have responsive keyboard and finger styling",()=>{
 assert.match(css,/\.kanji-inline/);
 assert.match(css,/\.kanji-info-dialog::backdrop/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/width:min\(340px,calc\(100vw - 36px\)\)/);
 assert.ok(app.includes('${interactiveKanjiText(w[0])}'));
});

test("grammar examples preserve line breaks and expose tappable kanji",()=>{
 const h=harness();
 h.context.example='日本語です。<br>本をよみます。';
 const rendered=vm.runInContext('interactiveKanjiHtml(example)',h.context);
 assert.ok(rendered.includes("<br>"),"HTML line break remains intact");
 assert.equal((rendered.match(/class="kanji-inline"/g)||[]).length,4);
 assert.ok(app.includes('${interactiveKanjiHtml(t.grammar)}'));
 assert.ok(app.includes('${interactiveKanjiHtml(t.example)}'));
});

test("lesson study and quiz prompts wire kanji lookup for every visible kanji",()=>{
 assert.match(app,/function lessonGuideHtml\(id\)/);
 assert.ok(app.includes("${lessonGuideHtml(id)}"));
 assert.ok(app.includes("interactiveKanjiHtml(formattedPrompt)"));
 assert.ok(app.includes("interactiveKanjiHtml(extra.passage)"));
 assert.ok(app.includes('dialog.querySelector("#kanjiInfoSpeak")'));
});

test("lesson quiz answer choices expose separate kanji lookup controls",()=>{
 const h=harness();
 const start=app.indexOf("function quizOptionKanjiHelp(");
 const end=app.indexOf("function renderQuestion()",start);
 assert.ok(start>0&&end>start);
 vm.runInContext(app.slice(start,end),h.context);
 const html=vm.runInContext('quizOptionKanjiHelp("日本語")',h.context);
 assert.match(html,/quiz-kanji-help-btn/);
 assert.equal((html.match(/quiz-kanji-help-btn/g)||[]).length,3);
 assert.doesNotMatch(html,/onclick="answer\(/);
 assert.ok(app.includes('quiz.lessonId&&!extra.audio?quizOptionKanjiHelp(option):""'));
 assert.ok(css.includes(".quiz-option-row>.option"));
});
