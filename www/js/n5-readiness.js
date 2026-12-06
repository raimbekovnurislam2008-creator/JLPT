/* N5 Quest — practice readiness indicators, not an official exam score estimate. */
(function(){
"use strict";
const SKILLS=["vocab","kanji","grammar","reading","listening"];
const MIN_ANSWERS=20, TARGET_PERCENT=80;
const copy={
 ru:{
  title:"Диагностика подготовки N5",subtitle:"Пять навыков на основе твоих ответов. Это не прогноз официального результата.",
  count:"навыков достигли учебного ориентира",note:"Учебный ориентир: от 20 ответов и точность не ниже 80% в каждом навыке. Для уверенности полезны также новые тексты и экзамены без подсказок.",
  names:{vocab:"Слова",kanji:"Кандзи",grammar:"Грамматика",reading:"Чтение",listening:"Аудирование"},
  unknown:"Нет ответов",more:n=>"Ещё "+n+" ответов для оценки",needs:"Нужно повторить",target:"Ориентир достигнут",action:"Тренировать",
  summary:"Продолжай постепенно закрывать слабые навыки",complete:"По текущим тренировкам все пять навыков достигли ориентира. Проверь себя на новых заданиях и пробных экзаменах."
 },
 en:{
  title:"N5 practice readiness",subtitle:"Five skill indicators based on your answers. This is not a prediction of an official exam score.",
  count:"skills meeting the practice target",note:"Practice target: at least 20 answers and 80% accuracy per skill. Keep testing yourself on unseen questions and timed mock exams.",
  names:{vocab:"Vocabulary",kanji:"Kanji",grammar:"Grammar",reading:"Reading",listening:"Listening"},
  unknown:"No attempts yet",more:n=>n+" more answers to assess",needs:"More practice needed",target:"Practice target met",action:"Practice",
  summary:"Work steadily on the skills that need attention",complete:"All five skills meet the practice target so far. Verify with new questions and timed mock exams."
 },
 ja:{
  title:"N5の学習診断",subtitle:"解答履歴から5つの技能を確認します。公式試験の合格予測ではありません。",
  count:"技能が練習目標を達成",note:"練習目標：各技能で20問以上、正答率80%以上。初めて見る問題や模擬試験でも確認しましょう。",
  names:{vocab:"単語",kanji:"漢字",grammar:"文法",reading:"読解",listening:"聴解"},
  unknown:"まだ解答がありません",more:n=>"評価まであと"+n+"問",needs:"復習が必要",target:"練習目標を達成",action:"練習する",
  summary:"弱い技能から少しずつ復習しましょう",complete:"5技能が練習目標を達成しています。新しい問題や模擬試験で再確認しましょう。"
 }
};
function integer(value){
 const number=Number(value);
 return Number.isFinite(number)?Math.max(0,Math.floor(number)):0;
}
function derive(skillStats){
 const stats=skillStats&&typeof skillStats==="object"?skillStats:{};
 const rows=SKILLS.map(key=>{
  const total=integer(stats[key]?.total);
  const correct=Math.min(total,integer(stats[key]?.correct));
  const pct=total?Math.round(correct/total*100):null;
  const enough=total>=MIN_ANSWERS;
  return {key,total,correct,pct,enough,met:enough&&pct>=TARGET_PERCENT,remaining:Math.max(0,MIN_ANSWERS-total)};
 });
 return {rows,met:rows.filter(r=>r.met).length,assessed:rows.filter(r=>r.enough).length,total:SKILLS.length};
}
function render(){
 const target=document.querySelector("#n5ReadinessRows");
 if(!target||typeof state==="undefined")return;
 const locale=document.querySelector("#language")?.value||"ru";
 const t=copy[locale]||copy.ru;
 const d=derive(state.skillStats);
 const set=(selector,value)=>{const el=document.querySelector(selector);if(el)el.textContent=value};
 set("#n5ReadinessHeading",t.title);
 set("#n5ReadinessIntro",t.subtitle);
 set("#n5ReadinessNote",t.note);
 set("#n5ReadinessCount",d.met+" / "+d.total);
 set("#n5ReadinessCountLabel",t.count);
 set("#n5ReadinessSummary",d.met===d.total?t.complete:t.summary);
 target.innerHTML=d.rows.map(row=>{
  const status=row.total===0?t.unknown:!row.enough?t.more(row.remaining):row.met?t.target:t.needs;
  const meterValue=row.enough?row.pct:Math.min(row.total,MIN_ANSWERS);
  const meterMax=row.enough?100:MIN_ANSWERS;
  const score=row.pct===null?"—":row.pct+"%";
  return '<div class="n5-readiness-skill">'+
   '<div class="n5-readiness-title"><b>'+t.names[row.key]+'</b><strong>'+score+'</strong></div>'+
   '<progress max="'+meterMax+'" value="'+meterValue+'" aria-label="'+t.names[row.key]+'"></progress>'+
   '<div class="n5-readiness-foot"><small>'+status+' · '+row.total+' / '+MIN_ANSWERS+'+</small>'+
   '<button class="secondary" type="button" data-readiness-skill="'+row.key+'">'+t.action+'</button></div></div>';
 }).join("");
 target.querySelectorAll("[data-readiness-skill]").forEach(button=>{
  button.addEventListener("click",()=>{if(typeof startQuiz==="function")startQuiz(button.dataset.readinessSkill);});
 });
}
if(typeof window.renderStats==="function"){
 const original=window.renderStats;
 window.renderStats=function(...args){const out=original.apply(this,args);render();return out;};
}
document.querySelector("#language")?.addEventListener("change",render);
window.addEventListener?.("pageshow",render);
window.n5QuestReadiness={derive,render,MIN_ANSWERS,TARGET_PERCENT};
render();
})();
