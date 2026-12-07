/* N5 Quest profile visit calendar. Only records real foreground app opens
 * from this feature onward. Never fabricates earlier visits from XP or lessons.
 * "Classic profile" restores the previous UI without removing tracked dates.
 */
(function(){
  "use strict";
  const PREF="n5quest-activity-calendar-visible",MAX_DAYS=5000;
  const WEEKDAYS={
    ru:["Пн","Вт","Ср","Чт","Пт","Сб","Вс"],
    en:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
    ja:["月","火","水","木","金","土","日"]
  };
  const TEXT={
    ru:{
      title:"Календарь активности",intro:"Дни, когда ты открывал N5 Quest. Одно посещение в день учитывается один раз.",
      all:"Всего дней",month:"В этом месяце",recent:"За 30 дней",streak:"Дней подряд",
      prev:"Предыдущий месяц",next:"Следующий месяц",show:"Показать календарь",hide:"Вернуть прежний вид",
      hidden:"Календарь скрыт. Прежний вид профиля восстановлен; история посещений сохранена.",
      active:"Открывал приложение",idle:"Нет посещения",unknown:"До начала учёта",future:"Будущая дата",
      start:"Учёт посещений ведётся с",note:"История до этой даты неизвестна. Дни занятий и серия XP не считаются посещениями автоматически.",
      day:"Выбранная дата",today:"Сегодня",legendActive:"Был активен",legendIdle:"Не заходил",legendUnknown:"Нет данных",
      empty:"Посещения появятся после первого запуска версии с календарём."
    },
    en:{
      title:"Activity calendar",intro:"Days you opened N5 Quest. Each date counts only once.",
      all:"Total days",month:"This month",recent:"Last 30 days",streak:"Day streak",
      prev:"Previous month",next:"Next month",show:"Show calendar",hide:"Restore classic profile",
      hidden:"Calendar hidden. The classic profile is back; your visit history is preserved.",
      active:"Opened the app",idle:"No visit recorded",unknown:"Before tracking began",future:"Future date",
      start:"Visit tracking started on",note:"Earlier days are unknown. Study XP and lesson streaks are not treated as app visits.",
      day:"Selected date",today:"Today",legendActive:"Visited",legendIdle:"No visit",legendUnknown:"No data",
      empty:"Visit days appear after your first launch of the calendar version."
    },
    ja:{
      title:"アクティビティカレンダー",intro:"N5 Questを開いた日を記録します。同じ日は1回だけ数えます。",
      all:"合計日数",month:"今月",recent:"直近30日",streak:"連続日数",
      prev:"前の月",next:"次の月",show:"カレンダーを表示",hide:"以前の表示に戻す",
      hidden:"カレンダーは非表示です。以前のプロフィール表示に戻しました。記録は残っています。",
      active:"アプリを開きました",idle:"訪問記録なし",unknown:"記録開始前",future:"未来の日付",
      start:"記録開始日",note:"開始前の履歴は不明です。XPやレッスンの記録から訪問日を推測しません。",
      day:"選択した日",today:"今日",legendActive:"訪問あり",legendIdle:"訪問なし",legendUnknown:"記録なし",
      empty:"カレンダー機能のあるバージョンを開くと記録されます。"
    }
  };
  const now=new Date();
  let viewYear=now.getFullYear(),viewMonth=now.getMonth(),selected=null;
  const $=selector=>document.querySelector(selector);
  const locale=()=>["ru","en","ja"].includes($("#language")?.value)?$("#language").value:"ru";
  const copy=()=>TEXT[locale()];
  function dateKey(value){
    const d=value instanceof Date?value:new Date(value);
    if(Number.isNaN(d.getTime()))return "";
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  }
  function validDate(value){
    if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const [year,month,day]=value.split("-").map(Number);
    if(year<2000||year>9999)return false;
    const d=new Date(year,month-1,day,12);
    return d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day;
  }
  function normalize(days){
    return [...new Set((Array.isArray(days)?days:[]).filter(validDate))].sort().slice(-MAX_DAYS);
  }
  function monthDays(year,month){
    if(!Number.isInteger(year)||!Number.isInteger(month)||month<0||month>11)return [];
    const first=(new Date(year,month,1,12).getDay()+6)%7;
    const total=new Date(year,month+1,0,12).getDate();
    return [...Array(first).fill(null),...Array.from({length:total},(_,i)=>dateKey(new Date(year,month,i+1,12)))];
  }
  function stats(progress,date=new Date()){
    const days=normalize(progress?.visitDays),today=dateKey(date);
    const visible=days.filter(d=>d<=today),set=new Set(visible);
    const from=new Date(date.getFullYear(),date.getMonth(),date.getDate()-29,12);
    const cutoff=dateKey(from),currentMonth=today.slice(0,7);
    const month=visible.filter(d=>d.startsWith(currentMonth)).length;
    const recent=visible.filter(d=>d>=cutoff).length;
    const last=set.has(today)?new Date(date.getFullYear(),date.getMonth(),date.getDate(),12):
      new Date(date.getFullYear(),date.getMonth(),date.getDate()-1,12);
    let streak=0;
    for(let i=0;i<MAX_DAYS;i++){
      const key=dateKey(new Date(last.getFullYear(),last.getMonth(),last.getDate()-i,12));
      if(!set.has(key))break;
      streak++;
    }
    return {total:visible.length,month,recent,streak,days:visible,started:validDate(progress?.visitTrackingStart)?progress.visitTrackingStart:(visible[0]||"")};
  }
  function recordVisit(date=new Date()){
    if(typeof state==="undefined"||!state||!state.done)return false;
    const key=dateKey(date);
    if(!validDate(key))return false;
    const previous=normalize(state.visitDays);
    const changed=!previous.includes(key);
    if(!validDate(state.visitTrackingStart))state.visitTrackingStart=previous[0]||key;
    if(changed){
      state.visitDays=normalize([...previous,key]);
      if(typeof save==="function")save();
    }
    render();
    return changed;
  }
  function visible(){
    try{return localStorage.getItem(PREF)!=="0";}
    catch{return true;}
  }
  function toggle(){
    const next=!visible();
    try{localStorage.setItem(PREF,next?"1":"0");}catch{}
    render();
    return next;
  }
  function elt(tag,text,className){
    const node=document.createElement(tag);
    if(text!==undefined)node.textContent=String(text);
    if(className)node.className=className;
    return node;
  }
  function formattedDate(key){
    if(!validDate(key))return key;
    const [year,month,day]=key.split("-").map(Number);
    return new Intl.DateTimeFormat({ru:"ru-RU",en:"en-US",ja:"ja-JP"}[locale()],{day:"numeric",month:"long",year:"numeric"}).format(new Date(year,month-1,day,12));
  }
  function render(){
    const host=$("#profileVisitCalendar");if(!host||typeof state==="undefined")return;
    const t=copy(),record=stats(state),today=dateKey(new Date()),dateSet=new Set(record.days);
    const put=(id,text)=>{const el=$(id);if(el)el.textContent=text;};
    put("#profileVisitTitle",t.title);put("#profileVisitIntro",t.intro);
    put("#profileVisitTotalLabel",t.all);put("#profileVisitMonthLabel",t.month);
    put("#profileVisitRecentLabel",t.recent);put("#profileVisitStreakLabel",t.streak);
    put("#profileVisitTotal",record.total);put("#profileVisitMonth",record.month);
    put("#profileVisitRecent",record.recent);put("#profileVisitStreak",record.streak);
    put("#profileVisitLegendActive",t.legendActive);
    put("#profileVisitLegendIdle",t.legendIdle);
    put("#profileVisitLegendUnknown",t.legendUnknown);
    put("#profileVisitTrackingNote",(record.started?t.start+" "+formattedDate(record.started)+". ":"")+t.note);
    const display=visible(),toggleButton=$("#profileVisitToggle"),panel=$("#profileVisitBody");
    if(toggleButton){toggleButton.textContent=display?t.hide:t.show;toggleButton.setAttribute("aria-expanded",String(display));}
    if(panel)panel.hidden=!display;
    const hidden=$("#profileVisitHidden");if(hidden){hidden.hidden=display;hidden.textContent=t.hidden;}
    if(!display)return;
    const prev=$("#profileVisitPrev"),next=$("#profileVisitNext");
    if(prev){prev.textContent="‹";prev.setAttribute("aria-label",t.prev);prev.title=t.prev;}
    const atCurrent=viewYear===new Date().getFullYear()&&viewMonth===new Date().getMonth();
    if(next){next.textContent="›";next.setAttribute("aria-label",t.next);next.title=t.next;next.disabled=atCurrent;}
    const monthTitle=$("#profileVisitMonthTitle");
    if(monthTitle)monthTitle.textContent=new Intl.DateTimeFormat({ru:"ru-RU",en:"en-US",ja:"ja-JP"}[locale()],{month:"long",year:"numeric"}).format(new Date(viewYear,viewMonth,1,12));
    const weeks=$("#profileVisitWeekdays"),grid=$("#profileVisitGrid"),detail=$("#profileVisitSelected");
    if(weeks){
      weeks.replaceChildren();
      for(const label of WEEKDAYS[locale()])weeks.append(elt("span",label));
    }
    if(!grid)return;
    grid.replaceChildren();
    const statusFor=date=>date>today?"future":record.started&&date<record.started?"unknown":dateSet.has(date)?"active":"idle";
    const showSelection=date=>{
      if(!detail)return;
      const status=statusFor(date);
      detail.textContent=t.day+": "+formattedDate(date)+" · "+t[status];
      grid.querySelectorAll("button[data-visit-date]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.visitDate===date)));
    };
    for(const key of monthDays(viewYear,viewMonth)){
      if(!key){const gap=elt("span",undefined,"profile-visit-gap");gap.setAttribute("aria-hidden","true");grid.append(gap);continue;}
      const status=statusFor(key),button=elt("button",Number(key.slice(-2)),"profile-visit-day is-"+status);
      button.type="button";button.dataset.visitDate=key;
      button.disabled=status==="future";
      button.title=formattedDate(key)+": "+t[status];
      button.setAttribute("aria-label",button.title);
      button.setAttribute("aria-pressed",String(selected===key));
      if(key===today)button.setAttribute("aria-current","date");
      button.addEventListener("click",()=>{selected=key;showSelection(key);});
      grid.append(button);
    }
    const chosen=selected&&selected.slice(0,7)===dateKey(new Date(viewYear,viewMonth,1,12)).slice(0,7)?selected:today;
    const available=chosen.slice(0,7)===dateKey(new Date(viewYear,viewMonth,1,12)).slice(0,7)?chosen:monthDays(viewYear,viewMonth).find(Boolean);
    if(available)showSelection(available);
  }
  function shiftMonth(delta){
    const proposed=new Date(viewYear,viewMonth+delta,1,12),today=new Date();
    if(proposed.getFullYear()>today.getFullYear()||(proposed.getFullYear()===today.getFullYear()&&proposed.getMonth()>today.getMonth()))return;
    viewYear=proposed.getFullYear();viewMonth=proposed.getMonth();selected=null;render();
  }
  function init(){
    $("#profileVisitPrev")?.addEventListener("click",()=>shiftMonth(-1));
    $("#profileVisitNext")?.addEventListener("click",()=>shiftMonth(1));
    $("#profileVisitToggle")?.addEventListener("click",toggle);
    $("#language")?.addEventListener("change",render);
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")recordVisit();});
    window.addEventListener("pageshow",()=>recordVisit());
    window.addEventListener("focus",()=>recordVisit());
    recordVisit();
  }
  window.n5QuestVisitCalendar={dateKey,validDate,normalize,monthDays,stats,recordVisit,visible,toggle,render,shiftMonth};
  init();
})();