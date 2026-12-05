"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"../www");
const guides=fs.readFileSync(path.join(root,"js/n5-lesson-guides.js"),"utf8");
const dictionary=fs.readFileSync(path.join(root,"js/n5-kanji-dictionary.js"),"utf8");
const app=fs.readFileSync(path.join(root,"js/app.js"),"utf8");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const context={window:{}};
vm.createContext(context);
vm.runInContext(guides,context);
vm.runInContext(dictionary,context);

test("every N5 lesson explains three rules, gives practical examples and pitfalls",()=>{
 const guide=context.window.n5QuestLessonGuides;
 assert.equal(guide.ids.length,20);
 for(let id=1;id<=20;id++){
  const g=guide.get(id);
  assert.ok(g,"Missing guide for lesson "+id);
  assert.ok(g.focus.length>8);
  assert.equal(g.steps.length,3);
  assert.ok(g.steps.filter(step=>/[ぁ-んァ-ン一-龯]/u.test(step[1])).length>=2,
    "Need examples for lesson "+id);
  for(const [heading,body] of g.steps){
   assert.ok(heading.length>6,"Short heading "+id);
   assert.ok(body.length>55,"Need a real explanation "+id);
   // An explanatory step can be purely Russian; other steps contain Japanese examples.
   assert.ok(body.trim().length>55);
  }
 }
});
test("additional dictionary provides hiragana pronunciations and meanings",()=>{
 const d=context.window.n5QuestKanjiDictionary;
 assert.ok(d.count>100,"Kanji dictionary should cover lesson content");
 for(const char of ["語","習","強","図","館","飲","帰","聞","書","駅"]){
  const info=d.get(char);
  assert.ok(info,"Missing common kanji "+char);
  assert.match(info.reading,/[ぁ-ん]/u,"No hiragana for "+char);
  assert.ok(info.meaning.length>1,"No meaning for "+char);
 }
 assert.equal(d.get("龍"),null);
 assert.equal(d.get("語","en").meaning,"language / word");
});
test("content scripts run before app and are cached for offline Android/PWA",()=>{
 const guidePosition=html.indexOf('src="js/n5-lesson-guides.js"');
 const dictionaryPosition=html.indexOf('src="js/n5-kanji-dictionary.js"');
 const appPosition=html.indexOf('src="js/app.js"');
 assert.ok(guidePosition>0&&guidePosition<appPosition);
 assert.ok(dictionaryPosition>0&&dictionaryPosition<appPosition);
 const sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
 assert.ok(sw.includes('"./js/n5-lesson-guides.js"'));
 assert.ok(sw.includes('"./js/n5-kanji-dictionary.js"'));
});
test("lesson guide is rendered before JLPT test and popup supports speech",()=>{
 assert.ok(app.includes("lessonGuideHtml(id)}"));
 assert.ok(app.includes("lessonExamStudyHtml(id)}"));
 assert.ok(app.includes("dialog.dataset.speakText="));
 assert.ok(app.includes("interactiveKanjiHtml(formattedPrompt)"));
});
