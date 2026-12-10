/* Dictionary panel uses existing vocabulary and main-kanji SRS IDs. */
(function(){"use strict";
const api=window.n5QuestDictionary;
const copy={
ru:{title:"Японский словарь N5",intro:"Поиск по словам, чтениям, ромадзи и переводам",open:"Открыть словарь",search:"Например: ねこ, neko, кошка",all:"Все",vocab:"Слова",kanji:"Кандзи",favorites:"Только избранное",results:"Найдено",empty:"Ничего не найдено",more:"Показать ещё",listen:"Озвучить",favorite:"В избранное",unfavorite:"Убрать из избранного",pin:"В приоритет повторения",unpin:"Убрать приоритет",note:"Личная заметка (до 300 символов)",save:"Сохранить заметку",saved:"Заметка сохранена",back:"К результатам",review:"Открыть повторение",explain:"Приоритет применяется только к новым карточкам. Сроки повторения и дневной лимит не меняются.",missing:"Английский перевод пока недоступен"},
en:{title:"N5 Japanese dictionary",intro:"Search words, readings, romaji and translations",open:"Open dictionary",search:"For example: ねこ, neko, cat",all:"All",vocab:"Words",kanji:"Kanji",favorites:"Favorites only",results:"Results",empty:"No results",more:"Show more",listen:"Listen",favorite:"Add to favorites",unfavorite:"Remove favorite",pin:"Prioritize in reviews",unpin:"Remove priority",note:"Personal note (up to 300 characters)",save:"Save note",saved:"Note saved",back:"Back to results",review:"Open reviews",explain:"Priority applies only to new cards. Review intervals and the daily limit remain unchanged.",missing:"English translation unavailable"},
ja:{title:"N5 日本語辞書",intro:"単語・読み方・ローマ字・翻訳で検索",open:"辞書を開く",search:"例：ねこ、neko、cat",all:"すべて",vocab:"単語",kanji:"漢字",favorites:"お気に入りのみ",results:"検索結果",empty:"見つかりません",more:"もっと見る",listen:"聞く",favorite:"お気に入りに追加",unfavorite:"お気に入りを解除",pin:"新規カードを優先",unpin:"優先を解除",note:"個人メモ（300文字まで）",save:"メモを保存",saved:"保存しました",back:"検索結果へ",review:"復習を開く",explain:"新規カードのみ優先します。復習間隔と1日の上限は変わりません。",missing:"英語訳は未登録"}
};
const q=id=>document.getElementById(id),lang=()=>document.querySelector("#language")?.value||"ru",labels=()=>copy[lang()]||copy.ru;
let bank=null,limit=24,selected=null,collection="";
function build(){
 if(bank)return bank;
 if(typeof reviewDeck!=="function")return [];
 const entries=reviewDeck().map(w=>{
 const gloss=(w.kind==="vocab"?window.n5QuestOpenVocabulary?.revisedGloss?.[w.jp]:null)||(typeof stage4Gloss!=="undefined"?(stage4Gloss[w.jp]||glossBook[w.jp]||window.n5QuestVocabExpansion?.gloss?.[w.jp]||window.n5QuestCurriculumGaps?.gloss?.[w.jp]||window.n5QuestCoreAudit?.gloss?.[w.jp]||window.n5QuestOpenVocabulary?.gloss?.[w.jp]):null);
 const kanji=w.kind==="kanji"?window.n5QuestKanjiDictionary?.get(w.jp,"en"):null;
 return {...w,en:kanji?.meaning||gloss?.[0]||window.n5QuestVisual?.get(w.jp)?.en||""};
 });
 return bank=api.index(entries);
}
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text??"";if(cls)n.className=cls;return n;}
function btn(text,fn,cls="secondary"){const b=el("button",text,cls);b.type="button";b.addEventListener("click",fn);return b;}
function meaning(w){return lang()==="en"?(w.en||w.ru):w.ru;}
function render(){
 const t=labels(),host=q("n5DictionaryResults");if(!host||typeof state==="undefined")return;
 for(const [id,v] of Object.entries({n5DictionaryTitle:t.title,n5DictionaryIntro:t.intro,n5DictionaryOpen:t.open,n5DictionaryAll:t.all,n5DictionaryVocab:t.vocab,n5DictionaryKanji:t.kanji,n5DictionaryFavoritesLabel:t.favorites,n5DictionaryExplain:t.explain,n5DictionaryReview:t.review})){q(id).textContent=v;}
 q("n5DictionarySearch").placeholder=t.search;q("n5DictionarySearch").setAttribute("aria-label",t.search);
 if(q("n5DictionarySection")?.hidden)return;
 const studio=window.n5QuestProfileStudio,studioUI=window.n5QuestProfileStudioUI;
 if(!studio?.list(state).some(c=>c.id===collection))collection="";
 const collectionHost=q("n5CollectionsHost");const summary=q("n5CollectionsSummary");if(summary)summary.textContent=lang()==="en"?"My collections":lang()==="ja"?"マイコレクション":"Мои коллекции";
 studioUI?.collectionControls(collectionHost,collection,id=>{collection=id;selected=null;limit=24;render();},id=>{collection=id;selected=null;limit=24;render();});
 const prefs=api.clean(state.dictionaryPrefs),results=api.search(studio?.filter(state,collection,build())||build(),q("n5DictionarySearch").value,q("n5DictionaryKind").value,prefs,q("n5DictionaryFavorites").checked);
 q("n5DictionaryCount").textContent=t.results+": "+results.length+" / "+build().length;
 host.replaceChildren();
 if(selected){
 const w=build().find(x=>x.id===selected);if(!w){selected=null;render();return;}
 const pref=prefs[w.id]||{},card=el("article","","n5-dictionary-detail");
 const reading=el("p",w.reading,"study-reading");window.n5QuestLearningStudio?.annotate(reading,w.jp,w.reading,"dictionary");card.append(btn(t.back,()=>{selected=null;render();}),el("h3",w.jp),reading,el("p",meaning(w)));
 const readings=el("div","","n5-reading-audio");window.n5QuestReadingAudio?.mount(readings,w.jp,w.reading);if(readings.children.length)card.append(readings);else card.append(btn(t.listen,()=>speak(w.jp,w.reading)));
 card.append(btn(pref.favorite?t.unfavorite:t.favorite,()=>{if(api.update(state,w.id,{favorite:!pref.favorite})){save();render();}}),btn(pref.pinned?t.unpin:t.pin,()=>{if(api.update(state,w.id,{pinned:!pref.pinned})){save();renderReviewHome();render();}}));
 if(w.kind==="vocab"&&window.n5QuestVisual?.get(w.jp)){const v=window.n5QuestVisual.get(w.jp);card.append(el("p",v.example),el("p",lang()==="en"?v.exampleEn:lang()==="ja"?"":v.exampleRu),btn(t.listen+" · 文",()=>speak(v.example)));}
 const collectionBox=el("div","","n5-word-collections");studioUI?.wordControls(collectionBox,w.id,render);card.append(collectionBox);
 const note=el("textarea","");note.maxLength=300;note.rows=3;note.value=pref.note||"";note.placeholder=t.note;note.setAttribute("aria-label",t.note);
 const status=el("p","");status.setAttribute("role","status");card.append(note,btn(t.save,()=>{if(api.update(state,w.id,{note:note.value}))save();status.textContent=t.saved;}),status);
 if(lang()==="en"&&!w.en)card.append(el("small",t.missing));
 host.append(card);return;
 }
 if(!results.length){host.append(el("p",t.empty));return;}
 for(const w of results.slice(0,limit)){
 const b=btn("",()=>{selected=w.id;render();},"secondary n5-dictionary-entry");
 const reading=el("span",w.reading,"study-reading");window.n5QuestLearningStudio?.annotate(reading,w.jp,w.reading,"dictionary");b.append(el("strong",w.jp+(prefs[w.id]?.favorite?" ★":"")),reading,el("small",meaning(w)));host.append(b);
 }
 if(results.length>limit)host.append(btn(t.more,()=>{limit+=24;render();}));
}
function init(){
 const open=q("n5DictionaryOpen");if(!open)return;
 open.addEventListener("click",()=>{const section=q("n5DictionarySection");section.hidden=!section.hidden;open.setAttribute("aria-expanded",String(!section.hidden));if(!section.hidden){selected=null;render();section.scrollIntoView({block:"start"});}});
 for(const id of ["n5DictionarySearch","n5DictionaryKind","n5DictionaryFavorites"])q(id).addEventListener(id==="n5DictionarySearch"?"input":"change",()=>{selected=null;limit=24;render();});
 q("n5DictionaryReview").addEventListener("click",()=>{go("review");closeReview();setReviewMode("all");});
 document.querySelector("#language")?.addEventListener("change",render);
 render();
}
window.n5QuestDictionaryUI={render,build};
if(typeof document!=="undefined")init();
})();
