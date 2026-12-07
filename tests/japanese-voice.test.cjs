"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"..");
const source=fs.readFileSync(path.join(root,"www/js/japanese-voice.js"),"utf8");
const app=fs.readFileSync(path.join(root,"www/js/app.js"),"utf8");
const native=fs.readFileSync(path.join(root,"native/android/N5QuestTTSPlugin.java"),"utf8");
const integration=fs.readFileSync(path.join(root,"scripts/integrate-android-tts.cjs"),"utf8");
const html=fs.readFileSync(path.join(root,"www/index.html"),"utf8");
const cache=fs.readFileSync(path.join(root,"www/sw.js"),"utf8");
function harness({isNative=true,voiceMissing=false,browserLanguages=[],recorded=null}={}){
 const calls=[],dialogs=[],nodes={};
 const nativePlugin={
  speak:async v=>{calls.push({native:v});if(voiceMissing)throw {code:"JAPANESE_VOICE_MISSING",message:"Missing Japanese data"};return {spoken:true};},
  checkVoice:async()=>({available:!voiceMissing}),
  openVoiceSettings:async()=>{calls.push({settings:true});return {opened:true};}
 };
 function fakeNode(tag="div"){
  const children={};
  return {
   id:"",className:"",open:false,attributes:{},innerHTML:"",textContent:"",style:{},
   appendChild(v){this.lastChild=v;},
   addEventListener(event,callback){this.handlers??={};this.handlers[event]=callback;},
   querySelector(selector){return children[selector]??=(fakeNode("span"));},
   setAttribute(key,value){this.attributes[key]=value;},
   showModal(){this.open=true;dialogs.push(this);},
   close(){this.open=false;},
   closest(){return null;}
  };
 }
 const doc={
  body:{appendChild(element){nodes[element.id]=element;}},
  querySelector(selector){
   if(selector==="#language")return {value:"ru"};
   if(selector==="#profileLanguageTitle")return null;
   if(selector==="#appNotice")return {textContent:""};
   return nodes[selector]||null;
  },
  createElement:fakeNode
 };
 const browser={
  voices:browserLanguages.map(lang=>({lang})),calls:[],
  getVoices(){return this.voices;},
  cancel(){},
  speak(utterance){this.calls.push(utterance);}
 };
 function SpeechSynthesisUtterance(text){this.text=text;}
 const win={
  Capacitor:isNative?{isNativePlatform:()=>true,Plugins:{N5QuestTTS:nativePlugin}}:null,
  speechSynthesis:browser,
  n5QuestRecordedAudio:recorded
 };
 vm.runInNewContext(source,{window:win,document:doc,SpeechSynthesisUtterance,console});
 return {voice:win.n5QuestVoice,calls,dialogs,nativePlugin,browser};
}
test("Android uses native Japanese speech instead of WebView voice lists",async()=>{
 const h=harness({isNative:true,browserLanguages:["en-US"]});
 assert.equal(await h.voice.speak("こんにちは",0.82),true);
 assert.equal(h.calls.length,1);
 assert.equal(h.calls[0].native.text,"こんにちは");
 assert.equal(h.calls[0].native.rate,0.82);
 assert.equal(h.browser.calls.length,0);
});
test("missing Japanese native data opens settings help, never reads Japanese in English",async()=>{
 const h=harness({voiceMissing:true,browserLanguages:["en-US"]});
 assert.equal(await h.voice.speak("日本語"),false);
 assert.equal(h.dialogs.length,1);
 assert.equal(h.dialogs[0].open,true);
 assert.equal(h.dialogs[0].querySelector("#n5VoiceHeading").textContent,"Настройка японской озвучки");
 assert.match(h.dialogs[0].querySelector("#n5VoiceStatus").textContent,/не установлен/);
 assert.equal(h.browser.calls.length,0);
 const help=h.dialogs[0];
 await help.handlers.click({target:{closest:()=>({dataset:{voiceAction:"settings"}})}});
 assert.ok(h.calls.some(x=>x.settings===true));
});
test("web uses Japanese browser voice without native Android",async()=>{
 const h=harness({isNative:false,browserLanguages:["en-US","ja-JP"]});
 assert.equal(await h.voice.speak("学生",0.95),true);
 assert.equal(h.browser.calls.length,1);
 assert.equal(h.browser.calls[0].lang,"ja-JP");
 assert.equal(h.browser.calls[0].voice.lang,"ja-JP");
 assert.equal(h.calls.length,0);
});
test("web with no Japanese voice offers install directions instead of false success",async()=>{
 const h=harness({isNative:false,browserLanguages:["en-US"]});
 assert.equal(await h.voice.speak("学生"),false);
 assert.equal(h.dialogs.length,1);
 assert.equal(h.browser.calls.length,0);
});
test("Android plugin checks Japanese language support and opens voice settings",()=>{
 for(const term of ['@CapacitorPlugin(name = "N5QuestTTS")',"TextToSpeech","Locale.JAPAN","LANG_MISSING_DATA","LANG_NOT_SUPPORTED","ACTION_INSTALL_TTS_DATA","checkVoice","openVoiceSettings","onDone","NATIVE_SPEECH_ERROR"]){
  assert.ok(native.includes(term),"Native TTS missing "+term);
 }
 assert.match(integration,/registerPlugin\(N5QuestTTSPlugin\.class\)/);
 assert.match(integration,/android\.intent\.action\.TTS_SERVICE/);
 for(const file of [".github/workflows/android-debug.yml",".github/workflows/android-beta-release.yml",".github/workflows/google-play-aab.yml"]){
  assert.ok(fs.readFileSync(path.join(root,file),"utf8").includes("node scripts/integrate-android-tts.cjs"),"TTS missing from "+file);
 }
});
test("all app speech paths use recorded-first service and JS is loaded before main app",()=>{
 assert.match(app,/window\.n5QuestVoice\.speak\(text,currentVoiceRate,reading\)/);
 assert.ok(html.indexOf('src="js/japanese-voice.js"')<html.indexOf('src="js/app.js"'));
 assert.match(cache,/"\.\/js\/japanese-voice\.js"/);
 assert.match(source,/n5VoiceProfileTest/);
});

test("recording wins over Android TTS, with explicit reading",async()=>{
 const calls=[];const h=harness({voiceMissing:true,recorded:{stop(){},play(...args){calls.push(args);return Promise.resolve("ended")}}});
 assert.equal(await h.voice.speak("生",.8,"せい"),true);assert.deepEqual(calls,[["生",.8,"せい"]]);assert.equal(h.calls.length,0);assert.equal(h.dialogs.length,0);
});
