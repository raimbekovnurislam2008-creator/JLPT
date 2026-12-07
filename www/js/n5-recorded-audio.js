/* Exact-match local audio player. All media is packaged at build time. */
(function(){"use strict";
 const normalize=s=>String(s??"").normalize("NFC").trim();
 const kana=s=>normalize(s).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
 const own=(obj,key)=>obj&&Object.prototype.hasOwnProperty.call(obj,key)?obj[key]:null;
 let active=null;
 function lookup(text,reading){
  const word=normalize(text),index=window.n5QuestRecordedIndex;
  if(!word||!index)return null;
  // Never silently substitute another reading of the same spelling.
  const file=reading?own(index.pairs,word+"|"+kana(reading)):own(index.sentences,word)||own(index.plain,word);
  return typeof file==="string"&&/^[a-f0-9]{64}\.(?:mp3|wav)$/.test(file)?file:null;
 }
 function stop(){
  if(active){const previous=active;active=null;previous.audio.pause();previous.finish("canceled");}
 }
 function sample(text,reading){
  const key=normalize(text)+"|"+kana(reading),index=window.n5QuestRecordedIndex;
  const file=own(index?.readingSamples,key),label=own(index?.readingSampleLabels,key);
  return typeof file==="string"&&/^[a-f0-9]{64}\.(?:mp3|wav)$/.test(file)&&typeof label==="string"?{file,label}:null;
 }
 function compound(text,reading){
  const key=normalize(text)+"|"+kana(reading),index=window.n5QuestRecordedIndex;
  const word=own(index?.compoundExampleLabels,key),yomi=own(index?.compoundExampleReadings,key);
  return typeof word==="string"&&typeof yomi==="string"&&(window.n5QuestWordAudio?.find(word,yomi)||lookup(word,yomi))?{word,reading:yomi}:null;
 }
 function playFile(file,rate=.95){
  if(!file||typeof Audio==="undefined")return null;
  stop();
  return new Promise(resolve=>{
   let audio;try{audio=new Audio("assets/recorded/"+file);}catch{resolve("error");return;}
   let settled=false,timer;
   const finish=status=>{
    if(settled)return;settled=true;clearTimeout(timer);
    if(active?.audio===audio)active=null;
    if(status!=="ended")audio.pause();
    resolve(status);
   };
   active={audio,finish};
   audio.playbackRate=Math.min(1.3,Math.max(.6,Number(rate)||.95));
   audio.preservesPitch=true;
   audio.addEventListener("ended",()=>finish("ended"),{once:true});
   audio.addEventListener("error",()=>finish("error"),{once:true});
   timer=setTimeout(()=>finish("error"),90000);
   try{const started=audio.play();if(started?.catch)started.catch(()=>finish("error"));}catch{finish("error");}
  });
 }
 function play(text,rate=.95,reading){return playFile(lookup(text,reading),rate);}
 function playReadingSample(text,rate=.95,reading){return playFile(sample(text,reading)?.file,rate);}
 window.n5QuestRecordedAudio=Object.freeze({lookup,play,stop,sample,playReadingSample,compound});
})();
