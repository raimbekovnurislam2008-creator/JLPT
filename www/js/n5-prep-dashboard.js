/* N5 Quest · personalized seven-day revision based on actual attempts.
 * Diagnostic is a 30-question learning sample, not a JLPT/NAT pass prediction.
 * Does not change the user's existing XP, streak, or lesson progress.
 */
(function(){"use strict";
const KEYS=["vocab","kanji","grammar","reading","listening"];
const COPY={
 ru:{
  practiceStart:"Начать проверку",
  practiceNote:"Учебная проверка, не официальный JLPT или NAT-TEST.",
  practiceCopy:"30 заданий · 45 минут · новые вопросы прежде повторных",
  practiceHeading:"Контрольная тренировка N5",
  title:"Контрольная подготовка N5",intro:"30 вопросов без подсказок: по 6 на каждый навык. Сначала новые задания. Повторные — только если банк исчерпан.",
  start:"Начать контрольную тренировку",sample:"Учебная проверка · 45 минут · не официальный JLPT / NAT-TEST",
  last:"Последняя контрольная тренировка",notYet:"Контрольная тренировка ещё не пройдена. Пока рекомендации основаны на обычных упражнениях.",
  score:"правильных",new:"новых",old:"повторных",notKnown:"Недостаточно попыток",
  overview:"Твои результаты по навыкам",basedCheck:"По последней контрольной тренировке",basedPractice:"По накопленным тренировкам",
  plan:"Личный план на 7 дней",daily:"Минут в день",noGuarantee:"Это план практики, а не прогноз результата или гарантия сдачи. Точнее всего проверять себя на ранее невиденных заданиях.",
  repeat:"Работа над ошибками",mixed:"Смешанная тренировка",diagnostic:"Повторная контрольная тренировка",
  focus:"Главный приоритет",support:"Дополнительный навык",review:"Закрепление",
  names:{vocab:"Слова",kanji:"Кандзи",grammar:"Грамматика",reading:"Чтение",listening:"Аудирование"}
 },
 en:{
  practiceStart:"Start check",
  practiceNote:"Practice only, not an official JLPT or NAT-TEST.",
  practiceCopy:"30 questions · 45 minutes · unseen first",
  practiceHeading:"N5 readiness check",
  title:"N5 readiness check",intro:"30 questions without hints: six per skill. Unseen questions first; old ones only when the bank runs short.",
  start:"Start readiness check",sample:"Practice diagnostic · 45 minutes · not an official JLPT / NAT-TEST",
  last:"Latest readiness check",notYet:"No readiness check yet. Recommendations currently use your regular practice data.",
  score:"correct",new:"unseen",old:"reused",notKnown:"Not enough attempts",
  overview:"Scores by skill",basedCheck:"From latest readiness check",basedPractice:"From cumulative practice",
  plan:"Personal 7-day study plan",daily:"Minutes per day",noGuarantee:"This is a study plan, not a prediction or guarantee of a pass. Verify using unfamiliar questions.",
  repeat:"Review mistakes",mixed:"Mixed practice",diagnostic:"Repeat readiness check",
  focus:"Main focus",support:"Supporting skill",review:"Reinforce",
  names:{vocab:"Vocabulary",kanji:"Kanji",grammar:"Grammar",reading:"Reading",listening:"Listening"}
 },
 ja:{
  practiceStart:"チェックを始める",
  practiceNote:"公式JLPT・NAT-TESTではありません。",
  practiceCopy:"30問 · 45分 · 未挑戦の問題を優先",
  practiceHeading:"N5 実力チェック",
  title:"N5 実力チェック",intro:"5分野から各6問、計30問。初めて解く問題を優先し、不足する場合だけ既出問題を使います。",
  start:"実力チェックを始める",sample:"45分の練習チェック · JLPT/NAT公式試験ではありません",
  last:"最近の実力チェック",notYet:"実力チェックはまだありません。現在は通常の練習結果を使います。",
  score:"正解",new:"未挑戦",old:"再出題",notKnown:"解答数が足りません",
  overview:"分野別の結果",basedCheck:"最近の実力チェックより",basedPractice:"これまでの練習より",
  plan:"7日間の学習プラン",daily:"1日の学習時間（分）",noGuarantee:"これは学習のための計画で、公式試験の合格予測・保証ではありません。初めて見る問題で確認してください。",
  repeat:"間違いの復習",mixed:"総合練習",diagnostic:"実力をもう一度確認",
  focus:"重点練習",support:"追加の練習",review:"定着",
  names:{vocab:"単語",kanji:"漢字",grammar:"文法",reading:"読解",listening:"聴解"}
 }
};
const EVIDENCE_COPY={"ru":{"title":"Готовность по новым экзаменам","note":"Учебный ориентир: за последние 14 дней два разных варианта каждого выбранного экзамена, без пропусков, от 80% в каждом навыке, не менее 80% незнакомых вопросов и 80% правильных среди них. Не официальный прогноз.","ready":"Учебный ориентир достигнут","pending":"Нужны дополнительные проверки","variants":"разных зачтённых вариантов","attempts":"полных пробников в истории","fresh":"Незнакомые вопросы","accuracy":"Точность на незнакомых","unknown":"Нет данных о новых ответах","latest":"Последняя проверка","mockSource":"По последнему пробному экзамену","mockLabel":"Последний пробный экзамен","start":"Начать новый вариант","fallback":"Закрепление навыка","weak":"Приоритет","missed":"пропущено"},"en":{"title":"Readiness on unfamiliar exam items","note":"Practice target: within 14 days, two different variants of each chosen exam, no unanswered items, 80% per skill, at least 80% unfamiliar items and 80% correct on those. Not an official prediction.","ready":"Practice target met","pending":"More evidence needed","variants":"different qualifying variants","attempts":"full mocks in history","fresh":"Unfamiliar questions","accuracy":"Unfamiliar-item accuracy","unknown":"No new-item evidence","latest":"Latest check","mockSource":"From latest mock exam","mockLabel":"Latest mock exam","start":"Start a new variant","fallback":"Reinforce skill","weak":"Priority","missed":"unanswered"},"ja":{"title":"未挑戦問題での実力確認","note":"練習目標：14日以内に各試験の異なる2回分、未解答なし、各技能80%以上、未挑戦問題80%以上かつその正答率80%以上。公式合格予測ではありません。","ready":"練習目標達成","pending":"追加の確認が必要","variants":"条件を満たした異なる回","attempts":"模試の履歴数","fresh":"未挑戦問題","accuracy":"未挑戦問題の正答率","unknown":"未挑戦問題の記録なし","latest":"最近の確認","mockSource":"最近の模試より","mockLabel":"最近の模試","start":"別の模試を始める","fallback":"技能の定着","weak":"重点","missed":"未解答"}};
function messages(lang){return COPY[lang]||COPY.ru;}
const clamp=(n,min=0,max=100000)=>Math.max(min,Math.min(max,Number.isFinite(Number(n))?Number(n):0));
function latestDiagnostic(progress){
 return (Array.isArray(progress?.examHistory)?progress.examHistory:[]).find(e=>e&&e.examType==="diagnostic"&&e.sections)||null;
}

const EXAM_COUNTS={vocab:9,kanji:12,grammar:17,reading:5,listening:24};
const TARGET=80, FRESH_MIN=80, WINDOW_DAYS=14;
function stamp(record){
 const timestamp=Number(record?.completedAt);
 if(Number.isFinite(timestamp)&&timestamp>0)return timestamp;
 const parsed=Date.parse(record?.date||"");
 return Number.isFinite(parsed)?parsed:0;
}
function latestAssessment(progress){
 const entries=(Array.isArray(progress?.examHistory)?progress.examHistory:[]).filter(e=>e&&["diagnostic","jlpt","nat"].includes(e.examType)&&e.sections);
 return entries.slice().sort((a,b)=>stamp(b)-stamp(a))[0]||null;
}
function assessMock(record,now=Date.now()){
 const type=record?.examType,variant=Number(record?.variant);
 const at=stamp(record),recent=at>0&&at<=now&&now-at<=WINDOW_DAYS*86400000;
 const valid=Boolean(["jlpt","nat"].includes(type)&&Number.isInteger(variant)&&variant>=1&&variant<=10&&Number(record?.total)===67&&KEYS.every(k=>Number(record?.sections?.[k]?.total)===EXAM_COUNTS[k]));
 let answered=0,correct=0,fresh=0,freshCorrect=0,verified=valid;
 const weak=[];
 if(valid)for(const key of KEYS){
  const s=record.sections[key],n=EXAM_COUNTS[key],a=Math.floor(clamp(s.answered??s.total,0,n)),c=Math.floor(clamp(s.correct,0,a));
  answered+=a;correct+=c;if(c*100<TARGET*n)weak.push(key);
  const e=record.evidence?.[key];
  if(!e||![e.answered,e.correct,e.fresh,e.freshCorrect].every(v=>Number.isInteger(v)&&v>=0)||e.answered!==a||e.correct!==c||e.fresh>a||e.freshCorrect>e.fresh||e.freshCorrect>c||c-e.freshCorrect>a-e.fresh){verified=false;continue;}
  fresh+=e.fresh;freshCorrect+=e.freshCorrect;
 }
 const complete=valid&&answered===67&&!record.timedOut;
 const freshPercent=verified&&answered?Math.round(fresh/answered*100):null;
 const freshAccuracy=verified&&fresh?Math.round(freshCorrect/fresh*100):null;
 const qualifies=Boolean(valid&&recent&&complete&&verified&&!weak.length&&fresh*100>=FRESH_MIN*answered&&freshCorrect*100>=TARGET*fresh&&fresh>0);
 return {type,variant,valid,recent,complete,verified,weak,answered,correct,fresh:verified?fresh:null,freshCorrect:verified?freshCorrect:null,freshPercent,freshAccuracy,qualifies};
}
function examReadiness(progress,now=Date.now()){
 const history=(Array.isArray(progress?.examHistory)?progress.examHistory:[]).map(e=>assessMock(e,now));
 const modes={};
 for(const type of ["jlpt","nat"]){
  const entries=history.filter(e=>e.type===type&&e.valid);
  const qualified=[...new Set(entries.filter(e=>e.qualifies).map(e=>e.variant))];
  modes[type]={qualified,ready:qualified.length>=2,attempts:entries.length,latest:entries[0]||null};
 }
 return modes;
}

function evaluate(progress){
 const record=latestAssessment(progress),recent=Boolean(record);
 const from=record?.sections||progress?.skillStats||{};
 const result=KEYS.map(skill=>{
  const item=from[skill]||{};
  const total=Math.floor(clamp(item.total));
  const answered=Math.min(total,Math.floor(clamp(recent?(item.answered??item.total):item.total)));
  const correct=Math.min(answered,Math.floor(clamp(item.correct)));
  const percent=total?Math.round(correct/total*100):null;
  const repeatErrors=(Array.isArray(progress?.mistakes)?progress.mistakes:[])
   .filter(e=>e?.section===skill)
   .reduce((sum,e)=>sum+Math.max(0,Math.min(20,(Number(e?.attempts)||1)-1)),0);
  // Unanswered sections get priority for collecting evidence; no fake zero scores.
  const urgency=total===0?200:percent===null?200:(100-percent)+Math.min(repeatErrors,20)*2+(recent?0:Math.max(0,20-total));
  return {skill,total,answered,correct,percent,repeatErrors,urgency};
 });
 result.sort((a,b)=>b.urgency-a.urgency||KEYS.indexOf(a.skill)-KEYS.indexOf(b.skill));
 return {record,recent,priorities:result,modes:examReadiness(progress)};
}
function plan(progress,minutes=120){
 const duration=[30,45,60,90,120].includes(Number(minutes))?Number(minutes):120;
 const {priorities}=evaluate(progress),ranked=priorities.map(r=>r.skill);
 const first=Math.round(duration*.46),second=Math.round(duration*.34),last=duration-first-second;
 const layout=[
  [ranked[0],ranked[1],"review"],
  [ranked[1],ranked[2],"review"],
  [ranked[2],ranked[3],"review"],
  [ranked[0],ranked[4],"review"],
  [ranked[1],ranked[3],"review"],
  ["mixed",ranked[0],"review"],
  ["diagnostic",ranked[1],"review"]
 ];
 return layout.map((steps,i)=>{
  if(i===6){
   if(duration<45)return {day:i+1,steps:[{key:"mixed",minutes:first},{key:ranked[0],minutes:second},{key:"review",minutes:last}]};
   const rest=duration-45,focus=Math.ceil(rest*2/3);
   return {day:i+1,steps:[{key:"diagnostic",minutes:45},{key:ranked[0],minutes:focus},{key:"review",minutes:rest-focus}].filter(s=>s.minutes>0)};
  }
  return {day:i+1,steps:steps.map((key,j)=>({key,minutes:[first,second,last][j]}))};
 });
}
function tag(name,cls,text){
 const el=document.createElement(name);if(cls)el.className=cls;
 if(text!==undefined)el.textContent=String(text);
 return el;
}
function render(){
 const root=document.querySelector("#n5PrepDashboard");if(!root||typeof state==="undefined")return;
 const lang=document.querySelector("#language")?.value||"ru",t=messages(lang),e=EVIDENCE_COPY[lang]||EVIDENCE_COPY.ru;
 const set=(selector,value)=>{const el=document.querySelector(selector);if(el)el.textContent=value;};
 set("#n5PrepTitle",t.title);set("#n5PrepIntro",t.intro);set("#n5PrepNotice",t.sample);
 set("#n5PrepPracticeHeading",t.practiceHeading);set("#n5PrepPracticeCopy",t.practiceCopy);set("#n5PrepPracticeNote",t.practiceNote);set("#n5PrepPracticeStart",t.practiceStart);
 set("#n5PrepStart",t.start);set("#n5PrepResultsTitle",t.overview);
 set("#n5PrepPlanTitle",t.plan);set("#n5PrepDailyLabel",t.daily);
 set("#n5PrepDisclaimer",t.noGuarantee);
 const selection=document.querySelector("#n5PrepDailyMinutes"),minutes=selection?.value||"120";
 const {record,recent,priorities,modes}=evaluate(state);
 set("#n5PrepEvidenceTitle",e.title);set("#n5PrepEvidenceNote",e.note);
 const recap=document.querySelector("#n5PrepRecap");if(recap){
  const exposure=record?.coverage;
  const prefix=record?(record.examType==="diagnostic"?t.last:e.mockLabel)+": "+Math.floor(clamp(record.score))+"/"+Math.floor(clamp(record.total))+" "+t.score+".":t.notYet;
  recap.textContent=prefix+(exposure?" · "+Math.floor(clamp(exposure.unseen))+" "+t.new+" · "+Math.floor(clamp(exposure.reused))+" "+t.old:"");
 }
 set("#n5PrepSource",recent?(record.examType==="diagnostic"?t.basedCheck:e.mockSource):t.basedPractice);
 const evidenceHost=document.querySelector("#n5PrepEvidence");
 if(evidenceHost){
  evidenceHost.replaceChildren();
  for(const type of ["jlpt","nat"]){
   const mode=modes[type],last=mode.latest,box=tag("article","n5-prep-skill n5-prep-evidence");
   box.append(tag("h4","",type==="jlpt"?"JLPT N5":"NAT-TEST 5Q"));
   box.append(tag("strong","",Math.min(2,mode.qualified.length)+"/2 · "+(mode.ready?e.ready:e.pending)));
   box.append(tag("small","",mode.qualified.length+" "+e.variants+" · "+mode.attempts+" "+e.attempts));
   if(last){
    box.append(tag("p","",last.verified?e.fresh+": "+(last.freshPercent??"—")+"% · "+e.accuracy+": "+(last.freshAccuracy??"—")+"%":e.unknown));
    if(last.weak.length)box.append(tag("small","",e.weak+": "+last.weak.map(k=>t.names[k]).join(", ")));
   }
   const btn=tag("button","secondary",e.start);btn.type="button";
   btn.addEventListener("click",()=>{const used=new Set((state.examHistory||[]).filter(r=>r.examType===type).map(r=>Number(r.variant)));let variant=Array.from({length:10},(_,i)=>i+1).find(v=>!used.has(v));if(!variant)variant=Array.from({length:10},(_,i)=>i+1).find(v=>!mode.qualified.includes(v))||1;startMockExam(type,variant);});
   box.append(btn);evidenceHost.append(box);
  }
 }
 const scores=document.querySelector("#n5PrepScores");
 if(scores){
  scores.replaceChildren();
  for(const row of priorities.slice().sort((a,b)=>KEYS.indexOf(a.skill)-KEYS.indexOf(b.skill))){
   const item=tag("div","n5-prep-skill");
   const top=tag("div","n5-prep-skill-head");
   top.append(tag("b","",t.names[row.skill]),tag("strong","",row.percent===null?"—":row.percent+"%"));
   const progress=tag("progress","");progress.max=100;progress.value=row.percent??0;progress.setAttribute("aria-label",t.names[row.skill]);
   const count=tag("small","",row.total?row.correct+"/"+row.total+" "+t.score+(row.answered<row.total?" · "+(row.total-row.answered)+" "+e.missed:""):t.notKnown);
   item.append(top,progress,count);scores.append(item);
  }
 }
 const tasks=document.querySelector("#n5PrepDays");if(!tasks)return;
 tasks.replaceChildren();
 for(const item of plan(state,minutes)){
  const day=tag("article","n5-prep-day"),heading=tag("h4","",String(item.day).padStart(2,"0"));
  const actions=tag("div","n5-prep-day-actions");
  for(const s of item.steps){
   const hasMistakes=Boolean(window.n5QuestMistakeReview?.count());
   const text=s.key==="review"?(hasMistakes?t.repeat:e.fallback+": "+t.names[priorities[0].skill]):s.key==="mixed"?t.mixed:s.key==="diagnostic"?t.diagnostic:t.names[s.key];
   const btn=tag("button","secondary",text+" · "+s.minutes+" "+(document.querySelector("#language")?.value==="en"?"min":document.querySelector("#language")?.value==="ja"?"分":"мин"));
   btn.type="button";
   btn.addEventListener("click",()=>{
    if(s.key==="review"){if(hasMistakes)window.n5QuestMistakeReview?.choose();else startQuiz(priorities[0].skill);}
    else if(s.key==="diagnostic")startDiagnosticN5();
    else startQuiz(s.key);
   });
   actions.append(btn);
  }
  day.append(heading,actions);tasks.append(day);
 }
}
window.n5QuestPrepDashboard={evaluate,plan,latestDiagnostic,latestAssessment,assessMock,examReadiness,render};
const start=document.querySelector("#n5PrepStart");
if(start)start.addEventListener("click",()=>startDiagnosticN5());
document.querySelector("#n5PrepDailyMinutes")?.addEventListener("change",render);
document.querySelector("#language")?.addEventListener("change",render);
render();
})();