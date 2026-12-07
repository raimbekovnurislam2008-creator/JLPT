/* Native vocabulary clips: exact word and reading, no homophone guessing.
 * Individual readings may use TTS if no recording exists. */
(function(){"use strict";
const kana=value=>String(value??"").normalize("NFKC").replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).trim();
function readings(value){return [...new Set(String(value??"").split(/[・･·、,／/;；\s]+/).map(x=>kana(x.replace(/[()（）.．-]/g,""))).filter(x=>/^[ぁ-ゖー]+$/.test(x)))];}
const map=new Map(),byWord=new Map();
for(const [word,reading,sha] of window.n5QuestWordAudioIndex||[]){if(!/^[a-f0-9]{40}$/.test(sha))continue;const k=kana(reading);map.set(word+"\u0001"+k,sha);const list=byWord.get(word)||[];list.push({reading:k,sha});byWord.set(word,list);}
function find(word,reading=""){const w=String(word??"").trim().normalize("NFKC"),r=readings(reading);if(r.length===1)return map.get(w+"\u0001"+r[0])||null;if(r.length>1)return null;
 // Without a reading do not guess an isolated kanji or a homograph.
 if(/^\p{Script=Han}$/u.test(w))return null;
 const list=byWord.get(w)||[];return list.length===1?list[0].sha:null;
}
function list(word,reading){return readings(reading).map(r=>({reading:r,recorded:!!find(word,r)}));}
let current=null;
function stop(){if(current){const item=current;current=null;item.audio.pause();item.resolve(false);}}
function play(sha,speed=.95){if(!/^[a-f0-9]{40}$/.test(sha||"")||typeof Audio==="undefined")return Promise.resolve(null);
 stop();return new Promise(resolve=>{const audio=new Audio("assets/word-audio/"+sha+".mp3"),item={audio,resolve};current=item;
 const finish=value=>{if(current!==item)return;current=null;resolve(value);};
 audio.playbackRate=Math.min(1.3,Math.max(.6,Number(speed)||.95));audio.addEventListener("ended",()=>finish(true),{once:true});audio.addEventListener("error",()=>finish(null),{once:true});
 try{const result=audio.play();if(result?.catch)result.catch(()=>finish(null));}catch{finish(null);}
 });}
window.n5QuestWordAudio=Object.freeze({readings,find,list,play,stop,count:map.size});
})();
