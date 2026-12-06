/* N5 Quest XP ranks — computed exclusively from already saved total XP.
   Rank and JLPT level are separate: experience never certifies JLPT proficiency. */
(function(){
 "use strict";
 const STEP=250;
 const names={
  ru:["Начинающий","Ученик","Практик","Исследователь","Знаток","Мастер"],
  en:["Beginner","Learner","Practitioner","Explorer","Scholar","Master"],
  ja:["初心者","学習者","練習者","探究者","熟練者","達人"]
 };
 function get(rawXP,locale="ru"){
  const xp=Math.max(0,Number.isFinite(Number(rawXP))?Math.floor(Number(rawXP)):0);
  const level=Math.floor(xp/STEP)+1, within=xp%STEP;
  const lang=names[locale]?locale:"ru";
  const name=names[lang][Math.min(level-1,names[lang].length-1)];
  const word=lang==="ru"?"Уровень":lang==="ja"?"レベル":"Level";
  return {level,xp,name,label:word+" "+level+" · "+name,progress:within,goal:STEP,percent:within/STEP*100,toNext:STEP-within};
 }
 window.n5QuestLevel={get,step:STEP};
})();
