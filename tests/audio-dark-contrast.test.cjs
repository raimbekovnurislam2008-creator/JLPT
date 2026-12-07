"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..","www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const css=read("css/audio-dark-contrast.css");
const html=read("index.html");
const sw=read("sw.js");
const app=read("js/app.js");
const locale=read("js/japanese-voice.js");
function contrast(foreground,background){
 const lum=hex=>{
  const rgb=hex.match(/[a-f\d]{2}/gi).map(pair=>parseInt(pair,16)/255)
   .map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);
  return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
 };
 const x=lum(foreground),y=lum(background);
 return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
function assertReadable(name,fg,bg){
 assert.ok(contrast(fg,bg)>=4.5, name+" normal-text contrast below WCAG AA");
}
function selectorBlock(selector){
 const i=css.indexOf(selector+"{");
 assert.ok(i>=0,"Missing component selector: "+selector);
 const j=css.indexOf("}",i);
 return css.slice(i,j+1);
}
test("fix is loaded last on web and precached on Android",()=>{
 assert.ok(html.indexOf('href="css/audio-dark-contrast.css"')>html.indexOf('href="css/typography-readability.css"'));
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})";/);
 assert.ok(sw.includes('"./css/audio-dark-contrast.css"'));
});
test("audio player is a dark, high-contrast surface in both themes",()=>{
 const player=selectorBlock("#page-quiz .quiz-panel .listening-box");
 assert.match(player,/background:linear-gradient\(135deg,#392536,#583448\)!important/);
 assert.match(player,/color:var\(--n5-audio-player-text\)!important/);
 assert.match(css,/html\[data-theme="dark"\] #page-quiz \.quiz-panel \.listening-box\{/);
 const label=selectorBlock("#page-quiz .quiz-panel .listening-box > label");
 assert.match(label,/color:#FFF4E9!important/);
 assert.match(label,/font-size:15px!important/);
 const dropdown=selectorBlock("#page-quiz .quiz-panel .listening-box select");
 assert.match(dropdown,/background:#FFF7EF!important/);
 assert.match(dropdown,/color:#482638!important/);
 assertReadable("Player label","FFF4E9","392536");
 assertReadable("Speed dropdown","482638","FFF7EF");
});
test("Japanese transcript respects hidden state and cannot inherit white on cream",()=>{
 const subtitle=selectorBlock("#page-quiz .quiz-panel .listening-box p.listening-script");
 assert.match(subtitle,/color:var\(--n5-audio-ink\)!important/);
 assert.match(subtitle,/background:var\(--n5-audio-paper\)!important/);
 assert.match(subtitle,/font-size:17px!important/);
 assert.match(css,/\.listening-script\[hidden\]\{\s*display:none!important;/);
 assert.match(css,/html\[data-theme="dark"\] #page-quiz \.quiz-panel \.listening-box p\.listening-script/);
 assertReadable("Light transcript","382436","FFF8F0");
 assertReadable("Dark transcript","FBEAF2","211B2C");
 assert.match(app,/class="listening-script" lang="ja" hidden/);
 assert.match(app,/function toggleListeningScript\(\)/);
});
test("quiz header, reading passages, grammar and feedback pair dark ink with dark surfaces",()=>{
 const selectors=[
  "html[data-theme=\"dark\"] #page-quiz .quiz-panel .quiz-header",
  "html[data-theme=\"dark\"] #page-quiz .quiz-panel .reading-passage",
  "html[data-theme=\"dark\"] #page-quiz .quiz-grammar .quiz-prompt",
  "html[data-theme=\"dark\"] #page-quiz .feedback.success",
  "html[data-theme=\"dark\"] #page-quiz .feedback.error",
  "html[data-theme=\"dark\"] #page-quiz .quiz-grammar mark",
  "html[data-theme=\"dark\"] #page-quiz .exam-clock"
 ];
 for(const selector of selectors)assert.ok(css.includes(selector),"Missing "+selector);
 assertReadable("Dark quiz header","F8EAF1","35283F");
 assertReadable("Dark grammar prompt","F9EAF0","382A42");
 assertReadable("Dark feedback success","ECFFEF","203F35");
 assertReadable("Dark feedback error","FFE8ED","4B2B36");
 assertReadable("Dark success choice","E3FFEE","204D3C");
 assertReadable("Dark wrong choice","FFE8EF","5A303C");
 assert.match(css,/background-image:none!important/);
});
test("all major dark content and error states keep deliberate backgrounds",()=>{
 for(const selector of [
  "#page-lesson .lesson-guide > h3",
  "#page-lesson .lesson-jlpt-format details",
  "#page-quiz .quiz-option-kanji-help .quiz-kanji-help-btn",
  "body .st7-option.is-correct",
  "body .st7-option.is-wrong",
  "body .st7-sentence-success",
  "#page-review .flash-actions button.again",
  "#page-review .flash-actions button.good",
  "body .n5-voice-help"
 ])assert.ok(css.includes(selector),"Missing dark-mode fix "+selector);
 assert.match(css,/html\[data-theme="dark"\] #page-lesson \.lesson-guide-step :is\(h4,p\)/);
 assert.match(css,/html\[data-theme="dark"\] body \.n5-voice-help p/);
 assertReadable("Dark voice help","D5B9C9","282134");
 assertReadable("Dark lesson text","F5E7EC","282134");
 assertReadable("Dark review good button","E9FFF1","23473B");
});
test("quiz and TTS functionality, languages and progress are unchanged",()=>{
 for(const snippet of [
   'class="listen-btn"','id="voiceRate"','class="script-toggle"',
   'id="listeningScript"','class="quiz-options"'
 ])assert.ok(app.includes(snippet),"Missing functional listening control "+snippet);
 for(const language of ["ru:","en:","ja:"])assert.ok(locale.includes(language));
 assert.doesNotMatch(css,/localStorage|resetProgress\(|window\.save\(/);
 assert.match(css,/@media\(max-width:420px\)/);
 assert.match(css,/:focus-visible/);
});
