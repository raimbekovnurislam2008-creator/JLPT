/* Course browser: only presentation/filtering; unlocking remains in app.js. */
(function(){"use strict";
const copy={ru:{title:"Все уроки",search:"Найти урок",placeholder:"Название или номер",all:"Все",available:"Доступные",done:"Пройденные",empty:"Уроки не найдены. Попробуй другой запрос.",count:(n,t)=>n+" из "+t+" уроков",expand:"Развернуть",collapse:"Свернуть"},en:{title:"All lessons",search:"Find a lesson",placeholder:"Title or number",all:"All",available:"Available",done:"Completed",empty:"No lessons found. Try another search.",count:(n,t)=>n+" of "+t+" lessons",expand:"Expand",collapse:"Collapse"},ja:{title:"全レッスン",search:"レッスンを検索",placeholder:"タイトルまたは番号",all:"すべて",available:"学習可能",done:"完了",empty:"レッスンが見つかりません。",count:(n,t)=>n+" / "+t+" レッスン",expand:"開く",collapse:"閉じる"}};
const q=id=>document.getElementById(id),t=()=>copy[q("language")?.value]||copy.ru;
let filter="all";const expanded=new Map();
function matches(card,query,mode){
 const normalized=String(query||"").trim().toLocaleLowerCase();
 return (mode==="all"||mode==="available"&&card.available||mode==="done"&&card.done)&&(!normalized||String(card.text).toLocaleLowerCase().includes(normalized));
}
function render(){
 const host=q("lessonList"),input=q("courseSearch");if(!host||!input)return;
 const words=t(),query=input.value.trim(),filtering=!!query||filter!=="all";
 q("courseBrowserTitle").textContent=words.title;q("courseSearchLabel").textContent=words.search;input.placeholder=words.placeholder;
 const controls=q("courseFilters");controls.setAttribute("aria-label",words.title);
 for(const btn of controls.querySelectorAll("[data-course-filter]")){btn.textContent=words[btn.dataset.courseFilter];btn.setAttribute("aria-pressed",String(btn.dataset.courseFilter===filter));}
 let count=0,total=0;
 for(const section of host.querySelectorAll(".path-chapter")){
  const cards=[...section.querySelectorAll(".lesson-card")],body=section.querySelector(".path-lessons"),heading=section.querySelector("h3");if(!body||!heading)continue;
  const key=section.dataset.courseUnit||String(total),done=cards.filter(c=>c.classList.contains("done")).length;
  let visible=0;for(const card of cards){const show=matches({text:card.textContent,available:card.classList.contains("available"),done:card.classList.contains("done")},query,filter);card.hidden=!show;visible+=Number(show);}
  total+=cards.length;count+=visible;section.hidden=visible===0;
  const open=filtering||(expanded.has(key)?expanded.get(key):cards.some(c=>c.classList.contains("available")));
  let toggle=heading.querySelector("button");if(!toggle){const title=heading.textContent;heading.replaceChildren();toggle=document.createElement("button");toggle.type="button";toggle.className="course-unit-toggle";const label=document.createElement("span");label.textContent=title;const meta=document.createElement("span");meta.className="course-unit-meta";toggle.append(label,meta);heading.append(toggle);toggle.addEventListener("click",()=>{if(!q("courseSearch").value.trim()&&filter==="all"){expanded.set(key,toggle.getAttribute("aria-expanded")!=="true");render();}});}
  body.id="course-unit-"+key;toggle.setAttribute("aria-controls",body.id);toggle.setAttribute("aria-expanded",String(open));toggle.querySelector(".course-unit-meta").textContent=done+"/"+cards.length+" "+(open?"−":"+");toggle.title=open?words.collapse:words.expand;body.hidden=!open;
 }
 q("courseResultCount").textContent=words.count(count,total);q("courseEmpty").hidden=count>0;q("courseEmpty").textContent=words.empty;
}
function init(){
 q("courseSearch")?.addEventListener("input",render);q("courseFilters")?.addEventListener("click",e=>{const b=e.target.closest("[data-course-filter]");if(b&&["all","available","done"].includes(b.dataset.courseFilter)){filter=b.dataset.courseFilter;render();}});
 q("language")?.addEventListener("change",render);
 if(typeof window.renderLessons==="function"){const original=window.renderLessons;window.renderLessons=function(...args){const result=original.apply(this,args);render();return result;};}
 render();
}
window.n5QuestCourseBrowser={matches,render};if(typeof document!=="undefined")init();
})();
