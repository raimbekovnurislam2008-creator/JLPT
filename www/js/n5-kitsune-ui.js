/* Companion UI. Uses DOM textContent and packaged original artwork only. */
(function(){"use strict";
const api=window.n5QuestKitsune;
const copy={
ru:{name:"Кицунэ",title:"Твой спутник",level:"Уровень дружбы",look:"Аксессуары",open:"Открыть спутника",next:"До следующего уровня",max:"Все уровни дружбы открыты",locked:"Откроется на уровне",active:"Выбрано",welcome:"こんにちは！ Когда будешь готов, продолжим учиться.",encourage:"いいね！ Отличное начало. Продолжай в своём темпе.",celebrate:"おめでとう！ Сегодняшняя цель достигнута!",note:"Дружба растёт вместе с твоим учебным XP. Аксессуары бесплатны."},
en:{name:"Kitsune",title:"Your companion",level:"Friendship level",look:"Accessories",open:"Meet your companion",next:"Until next level",max:"All friendship levels unlocked",locked:"Unlocks at level",active:"Selected",welcome:"こんにちは！ Let's study when you're ready.",encourage:"いいね！ Great start. Keep going at your own pace.",celebrate:"おめでとう！ Today's goal is complete!",note:"Friendship grows with your learning XP. Accessories are free."},
ja:{name:"キツネ",title:"学習の仲間",level:"なかよしレベル",look:"アクセサリー",open:"仲間を見る",next:"次のレベルまで",max:"すべてのレベルが解放されました",locked:"解放レベル",active:"選択中",welcome:"こんにちは！ 準備ができたら勉強しよう。",encourage:"いいね！ 自分のペースで続けよう。",celebrate:"おめでとう！ 今日の目標達成！",note:"学習XPでなかよしレベルが上がります。アクセサリーは無料です。"}
};
const q=id=>document.getElementById(id),language=()=>document.querySelector("#language")?.value||"ru";
let last="";
function text(id,value){const el=q(id);if(el)el.textContent=value;}
function render(force=false){
 if(typeof state==="undefined"||!q("n5KitsunePanel"))return;
 const lang=language(),t=copy[lang]||copy.ru,day=typeof today==="function"?today():new Date().toISOString().slice(0,10),s=api.status(state,day);
 const key=JSON.stringify([lang,s.xp,s.active,s.mood]);if(!force&&last===key)return;last=key;
 text("n5KitsuneTitle",t.title);text("n5KitsuneName",t.name);text("n5KitsuneHomeName",t.name);text("n5KitsuneLevel",t.level+" "+s.level+" · "+s.current[lang]);text("n5KitsuneHomeLevel",t.level+" "+s.level);
 text("n5KitsuneMood",t[s.mood]);text("n5KitsuneHomeMood",t[s.mood]);text("n5KitsuneOpen",t.open);text("n5KitsuneAccessories",t.look);text("n5KitsuneNote",t.note);
 text("n5KitsuneNext",s.next?t.next+": "+s.remaining+" XP":t.max);
 const meter=q("n5KitsuneProgress");meter.value=s.percent;meter.setAttribute("aria-label",t.level+" "+s.level);
 for(const id of ["n5KitsuneArt","n5KitsuneHomeArt"]){const img=q(id);img.src="assets/kitsune/"+s.active+".svg";img.dataset.mood=s.mood;}
 const host=q("n5KitsuneChoices");host.replaceChildren();
 for(const c of api.cosmetics){
  const unlocked=c.level<=s.level,b=document.createElement("button"),img=document.createElement("img"),label=document.createElement("span"),detail=document.createElement("small");
  b.type="button";b.className="secondary n5-kitsune-option";b.disabled=!unlocked;b.setAttribute("aria-pressed",String(c.id===s.active));
  img.src="assets/kitsune/"+c.id+".svg";img.alt="";img.width=64;img.height=64;img.loading="lazy";
  label.textContent=c[lang];detail.textContent=!unlocked?t.locked+" "+c.level:c.id===s.active?t.active:"";
  b.append(img,label,detail);b.addEventListener("click",()=>{if(api.select(state,c.id)){save();render(true);}});host.append(b);
 }
}
function init(){
 q("n5KitsuneOpen")?.addEventListener("click",()=>{go("profile");q("n5KitsunePanel")?.scrollIntoView({block:"start"});});
 document.querySelector("#language")?.addEventListener("change",()=>render(true));
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)render();});
 if(typeof window.renderStats==="function"){const original=window.renderStats;window.renderStats=function(...args){const result=original.apply(this,args);render();return result;};}
 window.addEventListener("pageshow",()=>render(true));render(true);
}
window.n5QuestKitsuneUI={render};
if(typeof document!=="undefined")init();
})();
