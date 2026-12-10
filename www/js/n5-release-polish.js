/* Grouped practice navigation; no changes to saved progress. */
(function(){"use strict";
const copy={
ru:{toolsShort:"Инструменты",libraryShort:"Грамматика",examExtras:"Диагностика и план подготовки",skills:"Навыки",exams:"Экзамены",tools:"Инструменты обучения",library:"Справочник по грамматике",stats:"Статистика",quests:"Задания",intensive:"Интенсивная подготовка",readiness:"Готовность",trend:"Точность по дням",practiceNav:"Разделы практики",progressNav:"Разделы прогресса"},
en:{toolsShort:"Tools",libraryShort:"Grammar",examExtras:"Diagnostic & study plan",skills:"Skills",exams:"Exams",tools:"Learning tools",library:"Grammar reference",stats:"Statistics",quests:"Quests",intensive:"Intensive preparation",readiness:"Readiness",trend:"Daily accuracy",practiceNav:"Practice sections",progressNav:"Progress sections"},
ja:{toolsShort:"ツール",libraryShort:"文法",examExtras:"実力診断と学習計画",skills:"技能",exams:"試験",tools:"学習ツール",library:"文法リファレンス",stats:"統計",quests:"クエスト",intensive:"集中対策",readiness:"実力チェック",trend:"日別正答率",practiceNav:"練習メニュー",progressNav:"進捗メニュー"}
};
function render(){const t=copy[document.querySelector("#language")?.value]||copy.ru;
 document.querySelectorAll("[data-polish-text]").forEach(n=>{if(t[n.dataset.polishText])n.textContent=t[n.dataset.polishText];});
 document.querySelectorAll("[data-polish-nav]").forEach(n=>n.setAttribute("aria-label",t[n.dataset.polishNav+"Nav"]));
}
function jump(id){const section=document.getElementById(id);if(!section||!section.closest(".page.active"))return false;
 const details=section.querySelector("details");if(["n5PracticeLibrary","n5PracticeTools","n5A1A2"].includes(id)&&details)details.open=true;
 const enclosing=section.closest("details");if(enclosing)enclosing.open=true;
 const heading=(id==="n5A1A2"?details?.querySelector("summary"):null)||section.querySelector("h2,h3,summary")||section;if(!heading.hasAttribute("tabindex"))heading.setAttribute("tabindex","-1");
 heading.focus({preventScroll:true});section.scrollIntoView({block:"start"});return true;
}
function init(){document.querySelectorAll("[data-n5-jump]").forEach(b=>b.addEventListener("click",()=>jump(b.dataset.n5Jump)));
 document.querySelector("#language")?.addEventListener("change",render);window.addEventListener("pageshow",render);render();}
window.n5QuestPolish={jump,render};if(typeof document!=="undefined")init();
})();
