/* N5 Quest — date-aware exam preparation. All dates are local calendar dates.
 * Plans are suggested workloads, not measured study minutes or pass guarantees.
 * Existing progress and review keys are unchanged. */
(function(){"use strict";
const DAY=86400000,SKILLS=["vocab","kanji","grammar","reading","listening"],DURATIONS=[30,45,60,90,120],LIMITS=[0,5,10,15,20,30,40,50];
const today=now=>{const d=new Date(now);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
function dayNumber(value){
 if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const [y,m,d]=value.split("-").map(Number),date=new Date(Date.UTC(y,m-1,d));
 return y>=2000&&y<=9999&&date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d?Math.floor(date.getTime()/DAY):null;
}
function normalize(value){
 const v=value&&typeof value==="object"?value:{};
 return {enabled:v.enabled===true&&dayNumber(v.date)!==null,type:v.type==="jlpt"?"jlpt":"nat",date:dayNumber(v.date)!==null?v.date:"",minutes:DURATIONS.includes(Number(v.minutes))?Number(v.minutes):120,newLimit:LIMITS.includes(Number(v.newLimit))?Number(v.newLimit):10,updatedAt:Math.max(0,Number(v.updatedAt)||0)};
}
function newLimit(progress){const p=normalize(progress?.examPlan);return p.enabled?p.newLimit:window.n5QuestStudio?.newLimit()??p.newLimit;}
function remainingDays(date,now=Date.now()){const d=dayNumber(date),n=dayNumber(today(now));return d===null||n===null?null:d-n;}
function mergeSettings(a,b){const l=normalize(a),r=normalize(b);return l.updatedAt>=r.updatedAt?l:r;}
function priorities(progress,type){
 const records=(Array.isArray(progress?.examHistory)?progress.examHistory:[]).filter(r=>r?.sections&&(r.examType===type||r.examType==="diagnostic")).sort((a,b)=>(Number(b.completedAt)||Date.parse(b.date)||0)-(Number(a.completedAt)||Date.parse(a.date)||0));
 const from=records[0]?.sections||progress?.skillStats||{};
 return SKILLS.map((skill,i)=>{
  const s=from[skill]||{},total=Math.max(0,Number(s.total)||0),correct=Math.min(total,Math.max(0,Number(s.correct)||0));
  const errors=(Array.isArray(progress?.mistakes)?progress.mistakes:[]).filter(e=>e?.section===skill).length;
  return {skill,i,accuracy:total?Math.round(correct/total*100):null,weight:total?Math.max(12,100-100*correct/total)+Math.min(20,errors)*2:90+Math.min(20,errors)*2};
 }).sort((a,b)=>b.weight-a.weight||a.i-b.i);
}
function allocate(minutes,weights){
 const sum=weights.reduce((a,b)=>a+b,0),raw=weights.map(w=>minutes*w/sum),base=raw.map(Math.floor);
 let rest=minutes-base.reduce((a,b)=>a+b,0);
 const order=raw.map((v,i)=>({i,f:v-base[i]})).sort((a,b)=>b.f-a.f||a.i-b.i);
 for(let i=0;i<rest;i++)base[order[i].i]++;
 return base;
}
function plan(progress,now=Date.now()){
 const settings=normalize(progress?.examPlan),days=remainingDays(settings.date,now),ranked=priorities(progress,settings.type);
 if(!settings.enabled||days===null||days<0)return {settings,days,ranked,phase:settings.enabled?"past":"inactive",steps:[],minutes:0};
 // On exam day allow a short optional warm-up, never a full mock.
 const phase=days===0?"exam":days<=2?"final":days<=7?"intensive":"foundation";
 const duration=days===0?Math.min(15,settings.minutes):settings.minutes;
 const steps=[];
 if(days>=3&&duration>=90&&days%4===0){
  steps.push({key:"mock",minutes:90});
  if(duration>90)steps.push({key:ranked[0].skill,minutes:duration-90});
 }else if(days>=3&&duration>=60&&days%4===2){
  steps.push({key:"diagnostic",minutes:45});
  steps.push({key:ranked[0].skill,minutes:duration-45});
 }else{
  const keys=days===0?["srs","review"]:days<=2?["srs",ranked[0].skill,ranked[1].skill,"review"]:["srs",...ranked.map(r=>r.skill),"review"];
  const weights=keys.map(k=>k==="srs"?days<=2?4:3:k==="review"?2:Math.max(1,ranked.find(r=>r.skill===k).weight/25));
  const times=allocate(duration,weights);
  keys.forEach((key,i)=>{if(times[i]>0)steps.push({key,minutes:times[i]});});
 }
 return {settings,days,ranked,phase,steps,minutes:duration};
}
const copy={
 ru:{title:"Интенсивная подготовка",intro:"Выбери дату экзамена — план адаптируется к твоим результатам.",type:"Экзамен",date:"Дата экзамена",minutes:"Минут в день",limit:"Новых карточек в день",save:"Сохранить план",off:"Отключить режим",inactive:"Настрой дату экзамена",past:"Дата прошла. Выбери новую дату.",days:"дн. до экзамена",exam:"Сегодня экзамен",final:"Финальное повторение",intensive:"Интенсивная подготовка",foundation:"Планомерная подготовка",today:"Задания на сегодня",priority:"Приоритет",note:"Время — рекомендуемая длительность, не таймер и не гарантия сдачи. В день экзамена — только лёгкое повторение.",invalid:"Выбери действительную дату экзамена не раньше сегодняшнего дня.",saved:"План сохранён",disabled:"Режим отключён",min:"мин",names:{vocab:"Слова",kanji:"Кандзи",grammar:"Грамматика",reading:"Чтение",listening:"Аудирование",srs:"Карточки SRS",review:"Работа над ошибками",mock:"Полный пробный экзамен",diagnostic:"Контрольная тренировка"},fallback:"Закрепление слабого навыка",open:"Открыть план"},
 en:{title:"Intensive exam preparation",intro:"Choose your exam date. The plan adapts to your results.",type:"Exam",date:"Exam date",minutes:"Minutes per day",limit:"New cards per day",save:"Save plan",off:"Turn off mode",inactive:"Set your exam date",past:"The exam date has passed. Choose a new date.",days:"days to exam",exam:"Exam today",final:"Final review",intensive:"Intensive preparation",foundation:"Steady preparation",today:"Today's tasks",priority:"Priority",note:"Suggested study durations, not timers or a pass guarantee. Only light review on exam day.",invalid:"Choose a valid exam date today or later.",saved:"Plan saved",disabled:"Mode disabled",min:"min",names:{vocab:"Vocabulary",kanji:"Kanji",grammar:"Grammar",reading:"Reading",listening:"Listening",srs:"SRS cards",review:"Mistake review",mock:"Full mock exam",diagnostic:"Readiness check"},fallback:"Reinforce weakest skill",open:"Open plan"},
 ja:{title:"試験集中対策",intro:"試験日を設定すると、結果に応じた学習計画が表示されます。",type:"試験",date:"試験日",minutes:"1日の学習時間（分）",limit:"1日の新規カード数",save:"計画を保存",off:"モードをオフ",inactive:"試験日を設定",past:"試験日が過ぎました。新しい日付を選んでください。",days:"日で試験",exam:"今日は試験日",final:"最終復習",intensive:"集中対策",foundation:"計画的な学習",today:"今日の課題",priority:"重点",note:"時間は目安です。タイマーや合格保証ではありません。試験当日は軽い復習だけにしましょう。",invalid:"今日以降の正しい試験日を選んでください。",saved:"保存しました",disabled:"オフにしました",min:"分",names:{vocab:"単語",kanji:"漢字",grammar:"文法",reading:"読解",listening:"聴解",srs:"SRSカード",review:"間違いの復習",mock:"模擬試験",diagnostic:"実力チェック"},fallback:"弱点の練習",open:"計画を開く"}
};
const q=id=>document.getElementById(id);
function node(name,text,cls){const e=document.createElement(name);e.textContent=text;if(cls)e.className=cls;return e;}
let lastKey="";
function render(force=false){
 const root=q("n5Intensive");if(!root||typeof state==="undefined")return;
 const lang=document.querySelector("#language")?.value||"ru",t=copy[lang]||copy.ru,p=plan(state);
 const key=JSON.stringify([p.settings,p.days,lang,p.steps,p.ranked.map(x=>[x.skill,x.accuracy])]);
 if(!force&&key===lastKey)return;
 lastKey=key;
 for(const [id,value] of Object.entries({n5IntensiveTitle:t.title,n5IntensiveIntro:t.intro,n5IntensiveTypeLabel:t.type,n5IntensiveDateLabel:t.date,n5IntensiveMinutesLabel:t.minutes,n5IntensiveLimitLabel:t.limit,n5IntensiveSave:t.save,n5IntensiveOff:t.off,n5IntensiveTasksTitle:t.today,n5IntensiveNote:t.note,n5IntensiveShortcut:t.open})){if(q(id))q(id).textContent=value;}
 const form=q("n5IntensiveForm");
 // Do not overwrite an unfinished edit during background progress updates.
 if(force||form?.dataset.dirty!=="true"){
  q("n5IntensiveType").value=p.settings.type;q("n5IntensiveDate").value=p.settings.date;q("n5IntensiveMinutes").value=String(p.settings.minutes);q("n5IntensiveLimit").value=String(p.settings.newLimit);
 }
 q("n5IntensiveDate").min=today(Date.now());
 q("n5IntensiveOff").disabled=!p.settings.enabled;
 q("n5IntensiveCountdown").textContent=p.phase==="inactive"?t.inactive:p.phase==="past"?t.past:p.phase==="exam"?t.exam:p.days+" "+t.days+" · "+t[p.phase];
 q("n5IntensivePriority").textContent=p.steps.length?t.priority+": "+p.ranked.slice(0,2).map(x=>t.names[x.skill]).join(" · "):"";
 const tasks=q("n5IntensiveTasks");tasks.replaceChildren();
 for(const step of p.steps){
  const hasErrors=Boolean(window.n5QuestMistakeReview?.count()),row=node("div","","n5-intensive-task");
  const label=step.key==="review"&&!hasErrors?t.fallback:t.names[step.key];
  const btn=node("button",label,"secondary");btn.type="button";
  btn.addEventListener("click",()=>{
   if(step.key==="srs"){go("review");closeReview();setReviewMode("all");}
   else if(step.key==="review"){if(hasErrors)window.n5QuestMistakeReview.choose();else startQuiz(p.ranked[0].skill);}
   else if(step.key==="mock"){const used=new Set((state.examHistory||[]).filter(r=>r.examType===p.settings.type).map(r=>Number(r.variant)));const variant=Array.from({length:10},(_,i)=>i+1).find(i=>!used.has(i))||1;startMockExam(p.settings.type,variant);}
   else if(step.key==="diagnostic")startDiagnosticN5();
   else startQuiz(step.key);
  });
  row.append(btn,node("span",step.minutes+" "+t.min));tasks.append(row);
 }
}
function init(){
 const root=q("n5Intensive");if(!root)return;
 const form=q("n5IntensiveForm"),message=q("n5IntensiveStatus");
 const words=()=>copy[document.querySelector("#language")?.value]||copy.ru;
 form.addEventListener("input",()=>{form.dataset.dirty="true";});
 form.addEventListener("submit",event=>{
  event.preventDefault();
  const value={enabled:true,type:q("n5IntensiveType").value,date:q("n5IntensiveDate").value,minutes:Number(q("n5IntensiveMinutes").value),newLimit:Number(q("n5IntensiveLimit").value),updatedAt:Date.now()};
  if(dayNumber(value.date)===null||remainingDays(value.date)<0){message.textContent=words().invalid;return;}
  state.examPlan=normalize(value);form.dataset.dirty="false";save();render(true);renderReviewHome();message.textContent=words().saved;
 });
 q("n5IntensiveOff").addEventListener("click",()=>{
  state.examPlan={...normalize(state.examPlan),enabled:false,updatedAt:Date.now()};form.dataset.dirty="false";save();render(true);message.textContent=words().disabled;
 });
 q("n5IntensiveShortcut")?.addEventListener("click",()=>{go("progress");root.scrollIntoView({block:"start"});});
 document.querySelector("#language")?.addEventListener("change",()=>render(true));
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)render();});
 window.addEventListener("pageshow",()=>render());
 if(typeof window.renderStats==="function"){const original=window.renderStats;window.renderStats=function(...args){const out=original.apply(this,args);render();return out;};}
 render(true);
}
window.n5QuestIntensive=Object.freeze({normalize,dayNumber,remainingDays,newLimit,mergeSettings,priorities,plan,render,LIMITS,DURATIONS});
if(typeof document!=="undefined")init();
})();
