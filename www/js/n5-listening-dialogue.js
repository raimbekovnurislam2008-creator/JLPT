/* N5 listening playback: speaker turns are narrated in sequence.
 * Android native TTS resolves on utterance completion. Browser TTS uses
 * speakAndWait's onend; stopping invalidates queued turns.
 * Speaker names are only visible in transcripts after an answer.
 */
(function(){"use strict";
const ROLE="(?:男|女|男性|女性|店員|客|先生|学生|母|父|子|兄|姉|弟|妹|友達|駅員|医者|看護師|アナウンス|A|B)";
const marker=new RegExp("(^|[。！？!?\\n])\\s*("+ROLE+")\\s*[：:]\\s*","gu");
let generation=0;
function turns(script){
 const raw=String(script??"").trim();if(!raw)return [];
 const out=[],re=new RegExp(marker.source,marker.flags);
 let last=null,from=0,match;
 while((match=re.exec(raw))){
  const end=match.index+(match[1]||"").length;
  if(last!==null){const text=raw.slice(from,end).trim();if(text)out.push({speaker:last,text});}
  else if(end>0){const text=raw.slice(0,end).trim();if(text)out.push({speaker:"",text});}
  last=match[2];from=re.lastIndex;
 }
 if(last!==null){const text=raw.slice(from).trim();if(text)out.push({speaker:last,text});}
 else out.push({speaker:"",text:raw});
 return out;
}
function spokenText(script){return turns(script).map(t=>t.text).join("").trim();}
function hasRoles(script){return turns(script).some(t=>!!t.speaker);}
function stop(){generation++;void window.n5QuestVoice?.stop?.();}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function transcriptHtml(script){
 return '<div class="n5-dialogue-transcript">'+turns(script).map(t=>
 '<p class="n5-dialogue-turn">'+(t.speaker?'<span class="n5-dialogue-speaker">'+escapeHtml(t.speaker)+'</span>':"")+
 '<span>'+escapeHtml(t.text)+'</span></p>').join("")+'</div>';
}
// Whole recordings and assembled exact clips are separate coverage types.
function sentencePieces(text){
 return String(text).match(/[^。！？!?]+[。！？!?]?/gu)?.map(x=>x.trim()).filter(Boolean)||[];
}
function recordingPlan(script,lookup=window.n5QuestRecordedAudio?.lookup){
 if(typeof lookup!=="function")return null;
 const segments=turns(script);
 if(!segments.length)return null;
 if(!hasRoles(script)&&lookup(String(script).trim()))return {kind:"full",turns:[{speaker:"",clips:[String(script).trim()]}]};
 const planned=[];
 for(const turn of segments){
  const pieces=sentencePieces(turn.text);
  const clips=lookup(turn.text)?[turn.text]:pieces.length>0&&pieces.every(x=>lookup(x))?pieces:null;
  if(!clips)return null;
  planned.push({speaker:turn.speaker,clips});
 }
 return {kind:"assembled",turns:planned};
}
async function playRecorded(script,rate=.95,onTurn){
 const version=++generation,plan=recordingPlan(script),voice=window.n5QuestVoice;
 if(!plan||!voice?.speakRecorded)return false;
 for(let i=0;i<plan.turns.length;i++){
  const turn=plan.turns[i];
  if(version!==generation)return false;
  onTurn?.({speaker:turn.speaker,index:i+1,total:plan.turns.length});
  for(const clip of turn.clips){
   if(version!==generation||!await voice.speakRecorded(clip,rate))return false;
  }
  if(i<plan.turns.length-1)await new Promise(resolve=>setTimeout(resolve,230));
 }
 if(version===generation)onTurn?.({speaker:"",index:plan.turns.length,total:plan.turns.length,done:true});
 return version===generation;
}
async function play(script,rate=.95,onTurn){
 const version=++generation,segments=turns(script);
 const voice=window.n5QuestVoice;
 if(!segments.length||!voice?.speak)return false;
 for(let i=0;i<segments.length;i++){
  if(version!==generation)return false;
  const turn=segments[i];
  onTurn?.({speaker:turn.speaker,index:i+1,total:segments.length});
  // Small natural separation, not an artificial second voice.
  const speed=Math.max(.6,Math.min(1.3,Number(rate)||.95));
  const recorded=window.n5QuestRecordedAudio;
  const pieces=turn.text.match(/[^。！？!?]+[。！？!?]?/gu)?.map(x=>x.trim()).filter(Boolean)||[];
  const clips=recorded?.lookup(turn.text)?[turn.text]:(pieces.length>1&&pieces.every(x=>recorded?.lookup(x))?pieces:[turn.text]);
  let spoken=true;for(const clip of clips){if(version!==generation)return false;spoken=await (voice.speakAndWait||voice.speak)(clip,speed);if(spoken===false)break;}
  if(version!==generation||spoken===false)return false;
  if(i<segments.length-1)await new Promise(resolve=>setTimeout(resolve,230));
 }
 if(version===generation)onTurn?.({speaker:"",index:segments.length,total:segments.length,done:true});
 return version===generation;
}
window.n5QuestListening=Object.freeze({turns,spokenText,hasRoles,transcriptHtml,play,stop,sentencePieces,recordingPlan,playRecorded});
})();