/* N5 listening dialogues: remove written speaker labels from synthesized speech.
   Preserve the original labelled dialogue for subtitles after training answers. */
(function(){"use strict";
const ROLE="(?:男|女|店員|客|先生|学生|母|父|子|兄|姉|妹|友達|駅員|医者|看護師|アナウンス)";
const labelPattern=new RegExp("(^|[。！？!?\\n])\\s*"+ROLE+"\\s*[：:]\\s*","gu");
function spokenText(script){
 const raw=String(script??"").trim();
 if(!raw)return "";
 return raw.replace(labelPattern,"$1").replace(/[ \t]{2,}/g," ").trim();
}
function hasRoles(script){return new RegExp("(^|[。！？!?\\n])\\s*"+ROLE+"\\s*[：:]","u").test(String(script??""));}
window.n5QuestListening=Object.freeze({spokenText,hasRoles});
})();
