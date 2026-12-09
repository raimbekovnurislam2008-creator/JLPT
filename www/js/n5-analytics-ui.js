/* Offline statistics, no third-party chart library. Accessible numeric labels. */
(function(){"use strict";
const api=window.n5QuestAnalytics;
const copy={
ru:{title:"Учебная статистика",intro:"История реальных занятий и ответов",period:"Период",days7:"7 дней",days28:"28 дней",active:"Учебные дни",answers:"Ответов",accuracy:"Точность",review:"Повторений",activity:"Календарь занятий",unknown:"Нет данных до начала учёта",idle:"Нет занятий",trained:"Учебная активность",selected:"Выбранный день",actions:"учебных действий",comparison:"Сравнение с предыдущим периодом",insufficient:"Недостаточно истории для сравнения",skills:"Навыки за период",weak:"Приоритет для тренировки",low:"Меньше пяти ответов — недостаточно данных",memory:"Состояние карточек SRS",seen:"Повторялись",mastered:"Закреплены",due:"Пора повторить",exam:"Динамика пробников",noExam:"Нет завершённых полных пробников",note:"История начинается с новых занятий. Посещения, рекомендуемые минуты и официальные баллы не вычисляются из этой статистики.",start:"Учёт с",notStarted:"Учёт начнётся с первого учебного действия.",practice:"Тренировать",names:{vocab:"Слова",kanji:"Кандзи",grammar:"Грамматика",reading:"Чтение",listening:"Аудирование"}},
en:{title:"Study analytics",intro:"Real learning activity and answers",period:"Period",days7:"7 days",days28:"28 days",active:"Study days",answers:"Answers",accuracy:"Accuracy",review:"Reviews",activity:"Study calendar",unknown:"Before tracking",idle:"No study",trained:"Study activity",selected:"Selected day",actions:"learning actions",comparison:"Compared with previous period",insufficient:"Not enough history to compare",skills:"Skills during period",weak:"Practice priority",low:"Fewer than five answers — insufficient data",memory:"SRS card status",seen:"Reviewed",mastered:"Consolidated",due:"Due",exam:"Mock exam trend",noExam:"No completed full mock exams",note:"History starts with new study activity. App visits, suggested minutes and official scores are not inferred from these data.",start:"Tracking since",notStarted:"Tracking begins with your first learning action.",practice:"Practice",names:{vocab:"Vocabulary",kanji:"Kanji",grammar:"Grammar",reading:"Reading",listening:"Listening"}},
ja:{title:"学習統計",intro:"実際の学習行動と回答の履歴",period:"期間",days7:"7日間",days28:"28日間",active:"学習日数",answers:"回答数",accuracy:"正答率",review:"復習回数",activity:"学習カレンダー",unknown:"記録開始前",idle:"学習なし",trained:"学習あり",selected:"選択した日",actions:"学習行動",comparison:"前の期間との比較",insufficient:"比較できる履歴がありません",skills:"期間中の技能",weak:"重点練習",low:"回答5問未満：データ不足",memory:"SRSカードの状態",seen:"復習済み",mastered:"定着",due:"復習時期",exam:"模擬試験の推移",noExam:"完了した模擬試験はありません",note:"新しい学習から記録します。起動日・予定時間・公式スコアは推定しません。",start:"記録開始",notStarted:"最初の学習行動から記録します。",practice:"練習",names:{vocab:"単語",kanji:"漢字",grammar:"文法",reading:"読解",listening:"聴解"}}
};
const q=id=>document.getElementById(id);
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text??"";if(cls)n.className=cls;return n;}
let selected="",last="";
function render(force=false){
 if(typeof state==="undefined"||!q("n5AnalyticsPanel")||!q("n5AnalyticsDisclosure")?.open||!q("page-progress")?.classList.contains("active"))return;
 const lang=document.querySelector("#language")?.value||"ru",t=copy[lang]||copy.ru,span=Number(q("n5AnalyticsRange").value)||7,s=api.snapshot(state,Date.now(),span),key=JSON.stringify([lang,s,selected]);
 if(!force&&key===last)return;last=key;
 for(const [id,value] of Object.entries({n5AnalyticsTitle:t.title,n5AnalyticsIntro:t.intro,n5AnalyticsPeriod:t.period,n5AnalyticsCalendarTitle:t.activity,n5AnalyticsSkillsTitle:t.skills,n5AnalyticsMemoryTitle:t.memory,n5AnalyticsExamTitle:t.exam,n5AnalyticsNote:t.note,n5AnalyticsStart:s.start?t.start+" "+s.start:t.notStarted,n5AnalyticsOption7:t.days7,n5AnalyticsOption28:t.days28})){q(id).textContent=value;}
 const metrics=q("n5AnalyticsMetrics");metrics.replaceChildren();
 for(const [label,value] of [[t.active,s.current.active+" / "+s.current.known],[t.answers,s.current.attempts],[t.accuracy,s.current.accuracy===null?"—":s.current.accuracy+"%"],[t.review,s.current.review]]){const card=el("div","","n5-analytics-metric");card.append(el("small",label),el("strong",String(value)));metrics.append(card);}
 const compare=q("n5AnalyticsCompare");compare.textContent=s.comparable?t.comparison+": "+t.answers+" "+(s.current.attempts-s.previous.attempts>=0?"+":"")+(s.current.attempts-s.previous.attempts)+(s.current.accuracy!==null&&s.previous.accuracy!==null?" · "+t.accuracy+" "+(s.current.accuracy-s.previous.accuracy>=0?"+":"")+(s.current.accuracy-s.previous.accuracy)+" pp":""):t.insufficient;
 const chart=q("n5AnalyticsCalendar");chart.replaceChildren();
 if(!s.days.some(d=>d.date===selected))selected=s.days.at(-1).date;
 for(const d of s.days){const b=el("button",d.date.slice(8),"n5-analytics-day");b.type="button";b.dataset.intensity=!d.known?"unknown":d.actions===0?"zero":d.actions<10?"low":d.actions<30?"medium":"high";b.setAttribute("aria-pressed",String(d.date===selected));b.setAttribute("aria-label",d.date+" · "+(!d.known?t.unknown:d.actions+" "+t.actions));b.title=b.getAttribute("aria-label");b.addEventListener("click",()=>{selected=d.date;render(true);});chart.append(b);}
 const d=s.days.find(d=>d.date===selected);q("n5AnalyticsDayDetail").textContent=t.selected+": "+d.date+" · "+(!d.known?t.unknown:d.actions+" "+t.actions+" · "+t.answers+": "+d.attempts+" · "+t.accuracy+": "+(d.accuracy===null?"—":d.accuracy+"%"));
 q("n5AnalyticsLegend").textContent=t.unknown+" · "+t.idle+" · "+t.trained;
 const trend=q("n5AnalyticsTrend");if(trend){trend.replaceChildren();
 for(const d of s.days){const item=el("div","","n5-trend-day"),meter=el("span","","n5-trend-meter"),bar=el("span","","n5-trend-fill");
 const value=d.accuracy;bar.style.height=(value===null?0:value)+"%";meter.append(bar);
 item.title=d.date+" · "+(value===null?"—":value+"% ("+d.correct+"/"+d.attempts+")");item.setAttribute("aria-label",item.title);
 item.append(el("small",value===null?"—":value+"%"),meter,el("small",d.date.slice(8)));trend.append(item);}
 }
 const skills=q("n5AnalyticsSkills");skills.replaceChildren();
 for(const skill of s.skills){const row=el("div","","n5-analytics-skill"),meter=el("progress","");meter.max=100;meter.value=skill.accuracy??0;meter.setAttribute("aria-label",t.names[skill.skill]);row.append(el("strong",t.names[skill.skill]),el("span",skill.accuracy===null?"—":skill.accuracy+"% ("+skill.correct+"/"+skill.attempts+")"),meter);skills.append(row);}
 const priority=q("n5AnalyticsPriority");priority.replaceChildren();
 if(s.weak){const b=el("button",t.practice+": "+t.names[s.weak.skill],"secondary");b.type="button";b.addEventListener("click",()=>startQuiz(s.weak.skill));priority.append(el("p",t.weak+": "+t.names[s.weak.skill]),b);}
 if(s.missing.length)priority.append(el("small",t.low+": "+s.missing.map(k=>t.names[k]).join(", ")));
 q("n5AnalyticsMemory").textContent=t.seen+": "+s.memory.seen+" · "+t.mastered+": "+s.memory.mastered+" · "+t.due+": "+s.memory.due;
 const exams=q("n5AnalyticsExams");exams.replaceChildren();
 for(const type of ["jlpt","nat"]){const box=el("div","","n5-analytics-exam"),values=s.exam[type];box.append(el("h4",type==="jlpt"?"JLPT N5":"NAT-TEST 5Q"));
 if(!values.length)box.append(el("p",t.noExam,"muted"));
 else{const bars=el("div","","n5-analytics-bars");for(const r of values){const item=el("div","","n5-analytics-bar"),meter=el("progress","");meter.max=67;meter.value=r.score;meter.setAttribute("aria-label",api.day(r.at)+" · "+r.score+"/67");item.append(el("small",api.day(r.at).slice(5)),meter,el("strong",r.score+"/67"));bars.append(item);}box.append(bars);}
 exams.append(box);}
}
function init(){
 q("n5AnalyticsDisclosure")?.addEventListener("toggle",()=>{if(q("n5AnalyticsDisclosure").open)render(true);});
 const progress=q("page-progress");if(progress&&typeof MutationObserver!=="undefined")new MutationObserver(()=>{if(progress.classList.contains("active"))render(true);}).observe(progress,{attributes:true,attributeFilter:["class"]});
 q("n5AnalyticsRange")?.addEventListener("change",()=>{selected="";render(true);});
 document.querySelector("#language")?.addEventListener("change",()=>render(true));
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)render();});
 if(typeof window.renderStats==="function"){const prev=window.renderStats;window.renderStats=function(...args){const result=prev.apply(this,args);render();return result;};}
 window.addEventListener("pageshow",()=>render(true));render(true);
}
window.n5QuestAnalyticsUI={render};
if(typeof document!=="undefined")init();
})();
