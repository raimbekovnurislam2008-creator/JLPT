/* Daily and weekly challenges; cosmetic badges only. */
(function(){"use strict";
const api=window.n5QuestChallenges;
const copy={
ru:{title:"Ежедневные задания",week:"Испытание недели",collection:"Коллекция достижений",open:"Все достижения",dailyDone:"Дневные задания выполнены!",weeklyDone:"Недельное испытание выполнено!",note:"Считаются уникальные действия с момента обновления. Награды — значки, без дополнительных XP.",locked:"Закрыто",unlocked:"Получено",correct:"Правильные ответы",review:"Повторённые карточки",sessions:"Завершённый урок или диалог",days:"Дни с учебными действиями",dialogue:"Разные завершённые диалоги",names:{first:"Первые шаги",five:"Пять уроков",twenty:"Путь к N5",reviews:"50 карточек",dialogues:"Три диалога на 3/3",xp:"500 XP",daily:"День сакуры",weekly:"Неделя мастерства"}},
en:{title:"Daily quests",week:"Weekly challenge",collection:"Achievement collection",open:"All achievements",dailyDone:"Daily quests completed!",weeklyDone:"Weekly challenge completed!",note:"Unique learning events count from this update. Rewards are badges, not extra XP.",locked:"Locked",unlocked:"Unlocked",correct:"Correct answers",review:"Reviewed cards",sessions:"Completed lesson or conversation",days:"Days with learning activity",dialogue:"Different completed conversations",names:{first:"First steps",five:"Five lessons",twenty:"Road to N5",reviews:"50 cards",dialogues:"Three perfect conversations",xp:"500 XP",daily:"Sakura day",weekly:"Mastery week"}},
ja:{title:"毎日のクエスト",week:"週間チャレンジ",collection:"実績コレクション",open:"すべての実績",dailyDone:"毎日のクエスト達成！",weeklyDone:"週間チャレンジ達成！",note:"更新後の重複しない学習行動を数えます。報酬はバッジのみで、XPは増えません。",locked:"未解放",unlocked:"獲得済み",correct:"正解した問題",review:"復習したカード",sessions:"完了したレッスンまたは会話",days:"学習した日数",dialogue:"完了した異なる会話",names:{first:"最初の一歩",five:"5レッスン",twenty:"N5への道",reviews:"50カード",dialogues:"会話3つ満点",xp:"500 XP",daily:"桜の日",weekly:"達成の一週間"}}
};
const q=id=>document.getElementById(id);
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text??"";if(cls)n.className=cls;return n;}
let last="";
function render(force=false){
 if(typeof state==="undefined"||!q("n5ChallengePanel"))return;
 const lang=document.querySelector("#language")?.value||"ru",t=copy[lang]||copy.ru,s=api.status(state),key=JSON.stringify([lang,s]);
 if(!force&&key===last)return;last=key;
 for(const [id,v] of Object.entries({n5ChallengeTitle:t.title,n5ChallengeHomeTitle:t.title,n5ChallengeOpen:t.open,n5ChallengeWeekTitle:t.week,n5ChallengeCollection:t.collection,n5ChallengeNote:t.note,n5ChallengeHomeCount:s.daily.filter(x=>x.value>=x.target).length+" / "+s.daily.length,n5ChallengeDailyDone:s.dailyDone?t.dailyDone:"",n5ChallengeWeeklyDone:s.weeklyDone?t.weeklyDone:"",n5ChallengeWeekRange:s.weekStart+" — "+s.weekEnd})){if(q(id))q(id).textContent=v;}
 for(const [id,tasks] of [["n5ChallengeDaily",s.daily],["n5ChallengeWeekly",s.weekly]]){
  const host=q(id);host.replaceChildren();
  for(const task of tasks){const row=el("div","","n5-challenge-task"),label=el("strong",t[task.key]),count=el("span",Math.min(task.value,task.target)+" / "+task.target),meter=el("progress","");meter.max=task.target;meter.value=Math.min(task.value,task.target);meter.setAttribute("aria-label",t[task.key]);row.append(label,count,meter);host.append(row);}
 }
 const host=q("n5ChallengeBadges");host.replaceChildren();
 for(const a of s.achievements){const card=el("article","","n5-challenge-badge"+(a.done?"":" locked"));card.append(el("span",a.icon),el("strong",t.names[a.id]),el("small",a.done?t.unlocked:t.locked));host.append(card);}
}
function init(){
 q("n5ChallengeOpen")?.addEventListener("click",()=>{go("progress");q("n5ChallengePanel")?.scrollIntoView({block:"start"});});
 document.querySelector("#language")?.addEventListener("change",()=>render(true));
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)render();});
 if(typeof window.renderStats==="function"){const prev=window.renderStats;window.renderStats=function(...args){const r=prev.apply(this,args);render();return r;};}
 window.addEventListener("pageshow",()=>render(true));render(true);
}
window.n5QuestChallengesUI={render};
if(typeof document!=="undefined")init();
})();
