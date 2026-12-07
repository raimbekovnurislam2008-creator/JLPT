/* Packaged neural speech. Keys include exact text, reading, and dialogue role. */
(function(){"use strict";
const norm=x=>String(x??"").normalize("NFKC").trim();
const role=x=>String(x||"").trim();
const key=(text,reading="",speaker="")=>JSON.stringify([norm(text),norm(reading),role(speaker)]);
const index=new Map((window.n5QuestNeuralAudioIndex||[]).filter(r=>Array.isArray(r)&&/^[a-f0-9]{64}$/.test(r[1])));
function find(text,reading="",speaker=""){return index.get(key(text,reading,speaker))||(!speaker?null:index.get(key(text,reading,"")))||null;}
let active=null;
function stop(){if(active){const a=active;active=null;a.audio.pause();a.resolve(false);}}
function play(id,speed=.95){if(!/^[a-f0-9]{64}$/.test(id||"")||typeof Audio==="undefined")return Promise.resolve(null);
 stop();return new Promise(resolve=>{const audio=new Audio("assets/neural-audio/"+id+".mp3"),a={audio,resolve};active=a;
 const finish=value=>{if(active!==a)return;active=null;resolve(value);};
 audio.playbackRate=Math.max(.6,Math.min(1.3,Number(speed)||.95));audio.addEventListener("ended",()=>finish(true),{once:true});audio.addEventListener("error",()=>finish(null),{once:true});
 try{audio.play()?.catch(finishError);}catch{finish(null);}function finishError(){finish(null);}
 });}
window.n5QuestNeuralAudio=Object.freeze({key,find,play,stop,count:index.size});
})();
