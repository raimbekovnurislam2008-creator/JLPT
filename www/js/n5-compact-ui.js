/* Compact disclosures preserve the existing mounted controls and their state. */
(function(){"use strict";
const words={ru:{profile:"Студия профиля",shop:"Sakura Shop · магазин",appearance:"Оформление и пропись",learning:"Настройки обучения",scene:"Цвет и фон",accessories:"Аксессуары",wardrobe:"Одежда и эффекты",review:"Повтор"},en:{profile:"Profile studio",shop:"Sakura Shop",appearance:"Appearance & writing",learning:"Learning settings",scene:"Color & background",accessories:"Accessories",wardrobe:"Outfits & effects",review:"Review"},ja:{profile:"プロフィール設定",shop:"桜ショップ",appearance:"外観と書き方",learning:"学習設定",scene:"色と背景",accessories:"アクセサリー",wardrobe:"衣装と効果",review:"復習"}};
function refresh(){const lang=document.getElementById("language")?.value||"ru",w=words[lang]||words.ru;for(const n of document.querySelectorAll("[data-compact-label]"))n.textContent=w[n.dataset.compactLabel]||n.textContent;const review=document.querySelector('.rpg-mobile-nav [data-page="review"] .nav-label');if(review){review.removeAttribute("data-i18n");review.textContent=w.review;}}
function reveal(target){if(typeof target==="string")target=document.getElementById(target);if(!target)return;let parent=target.parentElement;while(parent){if(parent.tagName==="DETAILS")parent.open=true;parent=parent.parentElement;}target.scrollIntoView({block:"start"});}
window.n5QuestCompactUI={refresh,reveal};
if(typeof document!=="undefined"){refresh();document.getElementById("language")?.addEventListener("change",refresh);window.addEventListener("pageshow",refresh);}
})();
