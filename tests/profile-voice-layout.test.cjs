"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const base=path.join(__dirname,"..");
const source=fs.readFileSync(path.join(base,"www/js/japanese-voice.js"),"utf8");
const css=fs.readFileSync(path.join(base,"www/css/ui-quality.css"),"utf8");

function createProfileButton(){
 const card={
  button:null,
  querySelector(){return null;},
  appendChild(button){this.button=button;}
 };
 const language={value:"ru"};
 const title={closest(selector){assert.equal(selector,".profile-settings-card");return card;}};
 const doc={
  body:{appendChild(){}},
  querySelector(selector){
   if(selector==="#language")return language;
   if(selector==="#profileLanguageTitle")return title;
   return null;
  },
  createElement(){
   const children={"strong":{textContent:""},"small":{textContent:""}};
   return {
    id:"",className:"",type:"",innerHTML:"",handlers:{},
    querySelector(selector){return children[selector];},
    addEventListener(type,fn){this.handlers[type]=fn;},
    children
   };
  }
 };
 const win={speechSynthesis:{getVoices(){return[];},speak(){},cancel(){}}};
 vm.runInNewContext(source,{window:win,document:doc,console});
 return {button:card.button,language,voice:win.n5QuestVoice};
}

test("Japanese voice settings button uses same three columns as profile actions",()=>{
 const {button}=createProfileButton();
 assert.ok(button,"Voice action should be injected into settings card");
 assert.equal(button.id,"n5VoiceProfileTest");
 assert.match(button.innerHTML,/<span class="n5-icon-chip" aria-hidden="true"><img src="assets\/icons\/volume\.svg"/);
 assert.match(button.innerHTML,/<span class="n5-voice-profile-copy"><strong><\/strong><small><\/small><\/span>/);
 assert.match(button.innerHTML,/<span class="n5-voice-profile-arrow" aria-hidden="true">→<\/span>/);
 assert.equal((button.innerHTML.match(/<span\b/g)||[]).length,3);
 assert.equal(typeof button.handlers.click,"function");
 assert.equal(button.children.strong.textContent,"Проверить японскую озвучку");
 assert.equal(button.children.small.textContent,"Проверка голоса и помощь с его установкой");
});

test("voice row grid reserves a fixed arrow column, so long text wraps",()=>{
 assert.match(css,/#page-profile \.profile-settings-card \.profile-setting-action\s*\{\s*display:grid/);
 assert.match(css,/grid-template-columns:40px minmax\(0,1fr\) 24px/);
 assert.match(css,/\.profile-setting-action > span:nth-child\(2\)\s*\{[^}]*grid-column:2/);
 assert.match(css,/\.profile-setting-action > span:nth-child\(2\) > :is\(strong,small\)\s*\{[^}]*white-space:normal/);
 assert.match(css,/\.profile-setting-action > span:last-child\s*\{[^}]*grid-column:3/);
 assert.match(css,/\.profile-setting-action > span:last-child\s*\{[^}]*width:24px/);
 assert.match(css,/@media\(max-width:380px\)/);
});

test("voice settings remain translated without redundant emoji next to the icon",()=>{
 for(const label of ["Проверить японскую озвучку","Test Japanese pronunciation","日本語の音声テスト"])
  assert.ok(source.includes('profile:"'+label+'"'),"Missing localized title "+label);
 assert.doesNotMatch(source,/profile:"🔊/);
 const {button}=createProfileButton();
 assert.ok(button.handlers.click);
});
