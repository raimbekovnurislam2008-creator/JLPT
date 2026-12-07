/* N5 Quest — turn answered mistakes into a repeatable review session.
   Existing historical mistakes without options stay readable, never gain invented distractors. */
(function(){"use strict";
const SKILLS=["vocab","kanji","grammar","reading","listening"];
const TEXT={
 ru:{title:"Работа над ошибками",intro:"Повтори вопросы, в которых ошибался, и закрепи правильный ответ.",count:"Ошибок для повторения",legacy:"Старые записи без вариантов ответа",filter:"Навык",all:"Все навыки",start:"Повторить до 10 ошибок",empty:"Ошибок для тестового повторения пока нет.",legacyHint:"Эти ошибки были сохранены до обновления. Их можно просмотреть как карточки, но нельзя честно восстановить старые варианты ответа.",answer:"Правильный ответ",explain:"Объяснение",quiz:"Работа над ошибками N5",done:"Правильно решённая ошибка удаляется из списка повторения.",names:{vocab:"Слова",kanji:"Кандзи",grammar:"Грамматика",reading:"Чтение",listening:"Аудирование"}},
 en:{title:"Review your mistakes",intro:"Retry questions you missed and reinforce their explanations.",count:"Questions ready for review",legacy:"Older records without answer options",filter:"Skill",all:"All skills",start:"Retry up to 10 mistakes",empty:"No quiz-ready mistakes yet.",legacyHint:"These mistakes were saved before this update. You can read them as cards, but the original answer choices cannot be reconstructed reliably.",answer:"Correct answer",explain:"Explanation",quiz:"N5 mistake review",done:"Correctly solved mistakes leave the review queue.",names:{vocab:"Vocabulary",kanji:"Kanji",grammar:"Grammar",reading:"Reading",listening:"Listening"}},
 ja:{title:"間違いの復習",intro:"間違えた問題をもう一度解き、解説で理解を深めましょう。",count:"復習できる問題",legacy:"選択肢のない以前の記録",filter:"分野",all:"すべて",start:"最大10問を復習する",empty:"復習できる問題はまだありません。",legacyHint:"以前の記録は元の選択肢が保存されていません。問題カードとして確認できますが、選択肢は再現しません。",answer:"正解",explain:"解説",quiz:"N5 間違いの復習",done:"正解した問題は復習リストから外れます。",names:{vocab:"単語",kanji:"漢字",grammar:"文法",reading:"読解",listening:"聴解"}}
};
function words(){return TEXT[document.querySelector("#language")?.value]||TEXT.ru;}
function key(item){
 const q=Array.isArray(item)?item[0]:item?.question;
 const skill=Array.isArray(item)?item?.[6]?.section:item?.section;
 return String(skill||"mixed")+"\u0001"+String(q||"");
}
function valid(item){
 if(!item||typeof item.question!=="string"||typeof item.answer!=="string"||!SKILLS.includes(item.section))return false;
 const choices=item.options,correct=Number(item.correctIndex);
 return Array.isArray(choices)&&choices.length===4&&new Set(choices).size===4&&Number.isInteger(correct)&&correct>=0&&correct<4&&choices[correct]===item.answer;
}
function entries(){return Array.isArray(state?.mistakes)?state.mistakes:[];}
function ready(skill="all",limit=10){
 const used=new Set(),out=[];
 for(const item of entries()){
  if(!valid(item)||(skill!=="all"&&item.section!==skill))continue;
  const id=key(item);if(used.has(id))continue;used.add(id);out.push(item);
  if(out.length>=limit)break;
 }
 return out;
}
function question(item){
 const extra={};
 if(item.audio)extra.audio=String(item.audio);
 if(item.passage){extra.passage=String(item.passage);extra.translation=String(item.translation||"");}
 return [item.question,item.answer,[...item.options],item.correctIndex,
  item.explain||"",extra,{section:item.section},item.explainI18n||null];
}
function remove(item){
 if(!Array.isArray(state?.mistakes))return 0;
 const target=key(item),before=state.mistakes.length;
 state.mistakes=state.mistakes.filter(entry=>key(entry)!==target);
 return before-state.mistakes.length;
}
function choose(){
 const selection=document.querySelector("#n5MistakeSkill")?.value||"all";
 const qs=ready(selection,10).map(question);
 if(!qs.length)return false;
 startCustomQuiz(qs,words().quiz,null,"mixed");
 if(quiz){quiz.mistakeReview=true;quiz.mistakeReviewCount=qs.length;}
 return true;
}
function chooseTopic(topic){
 const qs=ready("all",1000).filter(item=>window.n5QuestTopics?.classify(item)===topic).slice(0,10).map(question);
 if(!qs.length)return false;
 startCustomQuiz(qs,words().quiz,null,"mixed");
 if(quiz){quiz.mistakeReview=true;quiz.mistakeReviewCount=qs.length;}
 return true;
}
function textElement(tag,value,className){
 const el=document.createElement(tag);
 if(className)el.className=className;
 el.textContent=value;return el;
}
function showLegacy(container,t){
 container.replaceChildren();
 const old=[],seen=new Set();
 for(const entry of entries()){
  if(valid(entry)||!entry?.question||!entry?.answer)continue;
  const id=key(entry);if(seen.has(id))continue;seen.add(id);old.push(entry);if(old.length>=5)break;
 }
 if(!old.length)return;
 container.append(textElement("h4",t.legacy));
 container.append(textElement("p",t.legacyHint,"n5-mistake-muted"));
 for(const item of old){
  const details=document.createElement("details"),summary=textElement("summary",String(item.question));
  details.append(summary,textElement("p",t.answer+": "+String(item.answer)));
  if(item.explain)details.append(textElement("p",t.explain+": "+String(item.explain)));
  container.append(details);
 }
}
function render(){
 const host=document.querySelector("#n5MistakeLab");
 if(!host)return;
 const t=words();
 const set=(id,value)=>{const el=document.querySelector(id);if(el)el.textContent=value;};
 set("#n5MistakeHeading",t.title);set("#n5MistakeIntro",t.intro);
 set("#n5MistakeCountLabel",t.count);set("#n5MistakeCount",String(ready("all",1000).length));
 set("#n5MistakeSkillLabel",t.filter);set("#n5MistakeHelp",t.done);
 const selector=document.querySelector("#n5MistakeSkill");
 if(selector){
  const selected=selector.value||"all";
  selector.replaceChildren();
  for(const skill of ["all",...SKILLS]){
   const option=document.createElement("option");option.value=skill;option.textContent=skill==="all"?t.all:t.names[skill];
   selector.append(option);
  }
  selector.value=["all",...SKILLS].includes(selected)?selected:"all";
 }
 const start=document.querySelector("#n5MistakeStart");
 if(start){start.textContent=t.start;start.disabled=!ready(selector?.value||"all",1).length;start.onclick=choose;}
 const empty=document.querySelector("#n5MistakeEmpty");
 if(empty){empty.textContent=t.empty;empty.hidden=!start?.disabled;}
 const legacy=document.querySelector("#n5MistakeLegacy");if(legacy)showLegacy(legacy,t);
}
window.n5QuestMistakeReview={key,valid,ready,question,remove,choose,chooseTopic,render,count:()=>ready("all",1000).length,label:()=>words().start};
document.querySelector("#language")?.addEventListener("change",render);
document.querySelector("#n5MistakeSkill")?.addEventListener("change",render);
render();
})();
