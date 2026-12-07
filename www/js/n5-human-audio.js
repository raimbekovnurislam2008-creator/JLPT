/* Human recordings are kept distinct from synthesized speech. */
(function(){"use strict";
const data=window.n5QuestHumanAudioData||{},norm=x=>String(x??"").normalize("NFKC").trim();
const kana=x=>norm(x).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const valid=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const words=new Map(),byWord=new Map(),sentences=new Map();
for(const [w,r,id] of data.words||[]){if(!valid(id))continue;words.set(norm(w)+"\u0001"+kana(r),id);const a=byWord.get(norm(w))||[];a.push([kana(r),id]);byWord.set(norm(w),a);}
for(const [text,id] of data.sentences||[])if(valid(id))sentences.set(norm(text),id);
function findWord(word,reading=""){
 const w=norm(word),rs=window.n5QuestWordAudio?.readings(reading)||[];
 if(rs.length===1)return words.get(w+"\u0001"+kana(rs[0]))||null;
 if(rs.length>1||/^\p{Script=Han}$/u.test(w))return null;
 const a=byWord.get(w)||[];return a.length===1?a[0][1]:null;
}
const findSentence=text=>sentences.get(norm(text))||null;
const find=(text,reading="")=>findWord(text,reading)||(!reading?findSentence(text):null);
function questions(){return (data.exercises||[]).filter(x=>valid(x.sha)&&findSentence(x.audio)===x.sha&&x.options?.length===4&&new Set(x.options).size===4&&typeof x.question==="string").map((x,i)=>[
 x.question+"（"+String(x.id).replace(/^tatoeba-/,"")+"）",x.options[0],x.options,0,"Записанная фраза: "+x.audio,
 {audio:x.audio,topic:x.topic,humanAudio:x.sha},{section:"listening",kind:"point"},{ru:"Записанная фраза: "+x.audio,en:"Recorded sentence: "+x.audio,ja:"録音："+x.audio}
 ]);}
let active=null;
function stop(){if(active){const a=active;active=null;a.audio.pause();a.resolve(false);}}
function play(id,speed=.95){if(!valid(id)||typeof Audio==="undefined")return Promise.resolve(null);
 stop();return new Promise(resolve=>{const audio=new Audio("assets/human-audio/"+id+".mp3"),a={audio,resolve};active=a;
 const finish=v=>{if(active!==a)return;active=null;resolve(v);};audio.playbackRate=Math.max(.6,Math.min(1.3,Number(speed)||.95));audio.addEventListener("ended",()=>finish(true),{once:true});audio.addEventListener("error",()=>finish(null),{once:true});try{audio.play()?.catch(()=>finish(null));}catch{finish(null);}
 });}
function examples(char){return (data.examples?.[char]||[]).filter(x=>findWord(x[0],x[1]));}
window.n5QuestHumanAudio=Object.freeze({find,findWord,findSentence,questions,examples,play,stop,credits:()=>data.credits||[],count:words.size,sentenceCount:sentences.size});
})();
