/* N5 Quest — Japanese pronunciation with a native Android TextToSpeech
 * first choice, browser fallback, and explicit setup help for missing voices. */
(()=>{
 "use strict";
 const messages={
  ru:{
   title:"Настройка японской озвучки",intro:"На телефоне не найден работающий японский голос. Это можно исправить в настройках Android.",
   steps:"Настройки телефона → Система / Общие настройки → Преобразование текста в речь → Движок Google → Установить голосовые данные → Японский (日本語). Названия меню могут отличаться.",
   settings:"Открыть настройки голоса",test:"Проверить озвучку",close:"Закрыть",
   missing:"Японский голос ещё не установлен. Скачай японские голосовые данные и проверь снова.",
   ready:"Японский голос обнаружен. Пробую произнести こんにちは.",
   error:"Озвучка пока не запускается. Проверь, установлен ли японский голос и включена ли громкость мультимедиа.",
   fallback:"Если нужного пункта нет, установи или обнови «Распознавание и синтез речи от Google» в Google Play.",
   profile:"Проверить японскую озвучку",profileHelp:"Проверка голоса и помощь с его установкой",
   browser:"Браузер не обнаружил японский голос. Для Android попробуй голосовой пакет Google."
  },
  en:{
   title:"Set up Japanese pronunciation",intro:"No working Japanese voice was detected on your device. Install it in Android settings.",
   steps:"Phone Settings → System / General management → Text-to-speech output → Google speech engine → Install voice data → Japanese (日本語). Menu names vary by phone.",
   settings:"Open voice settings",test:"Test pronunciation",close:"Close",
   missing:"Japanese voice data is not installed yet. Download it and try again.",
   ready:"Japanese voice found. Playing こんにちは.",
   error:"Could not play Japanese. Check that the Japanese voice is installed and media volume is enabled.",
   fallback:"If the menu is missing, install or update Speech Recognition & Synthesis from Google Play.",
   profile:"Test Japanese pronunciation",profileHelp:"Check speech and help install Japanese voices",
   browser:"The browser cannot find a Japanese voice. On Android, try Google's voice pack."
  },
  ja:{
   title:"日本語の音声設定",intro:"日本語の音声が見つかりません。Android の設定でダウンロードできます。",
   steps:"端末の設定 → システム → テキスト読み上げ → Google 音声エンジン → 音声データをインストール → 日本語。端末によって項目名が異なります。",
   settings:"音声設定を開く",test:"音声テスト",close:"閉じる",
   missing:"日本語の音声データがまだありません。インストールしてからもう一度試してください。",
   ready:"日本語の音声が見つかりました。こんにちは を読み上げます。",
   error:"読み上げできません。日本語の音声データと音量を確認してください。",
   fallback:"メニューがない場合は Google の音声合成アプリを更新してください。",
   profile:"日本語の音声テスト",profileHelp:"音声の確認と設定方法",
   browser:"ブラウザーに日本語の音声が見つかりません。"
  }
 };
 const getLang=()=>document.querySelector("#language")?.value||"ru";
 const msg=()=>messages[getLang()]||messages.ru;
 const native=()=>{
  const cap=window.Capacitor;
  return cap?.isNativePlatform?.() && cap.Plugins?.N5QuestTTS?.speak
   ?cap.Plugins.N5QuestTTS:null;
 };
 function canceled(error){
  const code=String(error?.code||"");
  return code==="TTS_INTERRUPTED" || /interrupted|canceled/i.test(String(error?.message||""));
 }
 function notice(value){
  const banner=document.querySelector("#appNotice");
  if(banner)banner.textContent=value;
 }
 function ensureDialog(){
  let dialog=document.querySelector("#n5VoiceHelp");
  if(dialog)return dialog;
  dialog=document.createElement("dialog");
  dialog.id="n5VoiceHelp";
  dialog.className="n5-voice-help";
  dialog.setAttribute("aria-labelledby","n5VoiceHeading");
  dialog.innerHTML=`<div class="n5-voice-head"><h2 id="n5VoiceHeading"></h2>
  <button type="button" class="n5-voice-close" data-voice-action="close" aria-label="Close">×</button></div>
  <p id="n5VoiceIntro"></p><p id="n5VoiceSteps"></p><p id="n5VoiceFallback"></p>
  <p id="n5VoiceStatus" role="status" aria-live="polite"></p>
  <div class="n5-voice-actions"><button type="button" data-voice-action="settings"></button>
  <button type="button" data-voice-action="test"></button></div>`;
  dialog.addEventListener("click",async event=>{
   const button=event.target.closest("[data-voice-action]");
   if(!button)return;
   if(button.dataset.voiceAction==="close"){dialog.close();return;}
   if(button.dataset.voiceAction==="settings"){
    try{
     const plugin=native();
     if(plugin?.openVoiceSettings)await plugin.openVoiceSettings();
     else dialog.querySelector("#n5VoiceStatus").textContent=msg().steps;
    }catch(error){
     console.warn("[N5 Quest] Voice settings:",error);
     dialog.querySelector("#n5VoiceStatus").textContent=msg().steps;
    }
   }
   if(button.dataset.voiceAction==="test")await testVoice();
  });
  document.body.appendChild(dialog);
  return dialog;
 }
 function showHelp(message){
  const dialog=ensureDialog(),m=msg();
  const fields={
   "#n5VoiceHeading":m.title,"#n5VoiceIntro":m.intro,
   "#n5VoiceSteps":m.steps,"#n5VoiceFallback":m.fallback,
   "#n5VoiceStatus":message||""
  };
  for(const [selector,value] of Object.entries(fields))dialog.querySelector(selector).textContent=value;
  dialog.querySelector('[data-voice-action="settings"]').textContent=m.settings;
  dialog.querySelector('[data-voice-action="test"]').textContent=m.test;
  dialog.querySelector('[data-voice-action="close"]').setAttribute("aria-label",m.close);
  if(!dialog.open)dialog.showModal();
 }
 function browserSpeak(text,rate){
  if(!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance==="undefined"){
   showHelp(msg().error);return false;
  }
  const engine=window.speechSynthesis;
  const voices=engine.getVoices();
  const japanese=voices.find(v=>/^ja(?:-|$)/i.test(v.lang));
  if(voices.length&&!japanese){
   showHelp(msg().browser);
   return false;
  }
  engine.cancel();
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang="ja-JP";
  utterance.rate=rate;
  if(japanese)utterance.voice=japanese;
  utterance.onerror=event=>{
   if(!["canceled","interrupted"].includes(event.error))showHelp(msg().error);
  };
  try{engine.speak(utterance);return true;}
  catch(error){console.warn("[N5 Quest] Browser voice failed:",error);showHelp(msg().error);return false;}
 }
 async function systemSpeak(text,speed=.95){
  const phrase=String(text??"").trim();
  if(!phrase)return false;
  const rate=Math.min(1.3,Math.max(.6,Number(speed)||.95));
  const plugin=native();
  if(plugin){
   try{
    await plugin.speak({text:phrase,rate});
    return true;
   }catch(error){
    if(canceled(error))return false;
    console.warn("[N5 Quest] Android TTS:",error);
    const code=String(error?.code||"");
    if(code==="JAPANESE_VOICE_MISSING"){
     showHelp(msg().missing);
     return false;
    }
    // An older Android WebView may still have its own usable Japanese voice.
    return browserSpeak(phrase,rate);
   }
  }
  return browserSpeak(phrase,rate);
 }
 async function testVoice(){
  const plugin=native();
  if(plugin?.checkVoice){
   try{
    const result=await plugin.checkVoice();
    if(!result?.available){
     showHelp(msg().missing);
     return false;
    }
   }catch(error){console.warn("[N5 Quest] Check Japanese voice:",error);}
  }
  const dialog=document.querySelector("#n5VoiceHelp");
  if(dialog?.open)dialog.querySelector("#n5VoiceStatus").textContent=msg().ready;
  return systemSpeak("こんにちは。日本語を勉強しましょう。",.88);
 }
 function setupProfile(){
  const card=document.querySelector("#profileLanguageTitle")?.closest(".profile-settings-card");
  if(!card||card.querySelector("#n5VoiceProfileTest"))return;
  const button=document.createElement("button");
  button.id="n5VoiceProfileTest";
  button.className="profile-setting-action n5-voice-profile-button";
  button.type="button";
  button.innerHTML=`<span class="n5-icon-chip" aria-hidden="true"><img src="assets/icons/volume.svg" alt="" width="24" height="24"></span><span class="n5-voice-profile-copy"><strong></strong><small></small></span><span class="n5-voice-profile-arrow" aria-hidden="true">→</span>`;
  const update=()=>{button.querySelector("strong").textContent=msg().profile;
   button.querySelector("small").textContent=msg().profileHelp;};
  update();
  button.addEventListener("click",()=>{update();testVoice()});
  card.appendChild(button);
 }
 // Unlike browserSpeak(), this resolves only when the utterance ends.
 // Speaker-by-speaker dialogue playback needs that boundary to avoid cutting off
 // or overlapping each turn. Android TTS already resolves on onDone.
 async function systemSpeakAndWait(text,speed=.95){
  if(native())return systemSpeak(text,speed);
  const engine=window.speechSynthesis;
  if(!engine||typeof SpeechSynthesisUtterance==="undefined")return systemSpeak(text,speed);
  const voices=engine.getVoices(),japanese=voices.find(v=>/^ja(?:-|$)/i.test(v.lang));
  if(voices.length&&!japanese){showHelp(msg().browser);return false;}
  return new Promise(resolve=>{
   const utterance=new SpeechSynthesisUtterance(String(text));
   utterance.lang="ja-JP";utterance.rate=Math.min(1.3,Math.max(.6,Number(speed)||.95));
   if(japanese)utterance.voice=japanese;
   let ended=false;
   const done=ok=>{if(!ended){ended=true;resolve(ok);}};
   utterance.onend=()=>done(true);
   utterance.onerror=event=>{if(!["canceled","interrupted"].includes(event.error))showHelp(msg().error);done(false);};
   try{engine.cancel();engine.speak(utterance);}
   catch(error){console.warn("[N5 Quest] Browser dialogue TTS:",error);done(false);}
  });
 }
 let voiceGeneration=0;
 async function stop(){
  voiceGeneration++;window.n5QuestRecordedAudio?.stop();window.n5QuestWordAudio?.stop();window.n5QuestKanaAudio?.stop();
  window.speechSynthesis?.cancel();
  try{if(native()?.stop)await native().stop();}catch(error){console.warn("[N5 Quest] Stop TTS:",error);}
 }
 async function preferred(text,speed=.95,reading="",wait=false){
  const generation=++voiceGeneration,recordings=window.n5QuestWordAudio;
  recordings?.stop();const extra=window.n5QuestRecordedAudio;extra?.stop();window.n5QuestKanaAudio?.stop();
  const sha=recordings?.find(text,reading);
  if(sha){
   window.speechSynthesis?.cancel();
   try{if(native()?.stop)await native().stop();}catch{}
   if(generation!==voiceGeneration)return false;
   const result=await recordings.play(sha,speed);
   if(result!==null)return result;
   if(generation!==voiceGeneration)return false;
  }
  const choices=recordings?.readings(reading)||[];
  const exact=choices.length===1?choices[0]:undefined;
  if(choices.length<=1&&extra?.lookup(text,exact)){
   window.speechSynthesis?.cancel();try{if(native()?.stop)await native().stop();}catch{}
   if(generation!==voiceGeneration)return false;
   const result=await extra.play(text,speed,exact);
   if(result==='ended')return generation===voiceGeneration;
   if(result==='canceled'||generation!==voiceGeneration)return false;
  }
  const fallback=choices.length===1?choices[0]:text;
  return wait?systemSpeakAndWait(fallback,speed):systemSpeak(fallback,speed);
 }
 const speak=(text,speed=.95,reading="")=>preferred(text,speed,reading,false);
 const speakAndWait=(text,speed=.95,reading="")=>preferred(text,speed,reading,true);
 async function speakReading(text,speed=.95,reading=""){
  const extra=window.n5QuestRecordedAudio,original=window.n5QuestWordAudio;
  if(original?.find(text,reading)||extra?.lookup(text,reading)||!extra?.sample?.(text,reading))return speak(text,speed,reading);
  const pending=stop(),generation=voiceGeneration;await pending;
  if(generation!==voiceGeneration)return false;
  const result=await extra.playReadingSample(text,speed,reading);
  if(result==="ended")return generation===voiceGeneration;
  if(result==="canceled"||generation!==voiceGeneration)return false;
  return speak(text,speed,reading);
 }
 // Strict recorded playback for native listening tasks. No silent TTS fallback.
 async function speakRecorded(text,speed=.95){
  const extra=window.n5QuestRecordedAudio;
  const pending=stop(),generation=voiceGeneration;await pending;
  if(generation!==voiceGeneration)return false;
  const status=extra?.lookup(text)?await extra.play(text,speed):"error";
  if(generation!==voiceGeneration||status==="canceled")return false;
  if(status==="ended")return true;
  notice(({ru:"Запись недоступна. Попробуй воспроизвести её снова.",en:"Recording unavailable. Try playing it again.",ja:"録音を再生できません。もう一度お試しください。"})[getLang()]||"Recording unavailable.");
  return false;
 }
 window.n5QuestVoice={speak,speakAndWait,speakReading,speakRecorded,stop,testVoice,showHelp,setupProfile};
 // Scripts are loaded at the end of body: the profile DOM already exists.
 setupProfile();
})();
