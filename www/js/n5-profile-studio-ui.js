/* Localized profile controls and reversible home widgets. */
(function(){"use strict";
const api=window.n5QuestProfileStudio,q=id=>document.getElementById(id),lang=()=>q("language")?.value||"ru";
const copy={
ru:{title:"Студия профиля",frame:"Рамка аватара",banner:"Декор баннера",titleChoice:"Титул",home:"Главный экран",kitsune:"Кицунэ",challenges:"Ежедневные задания",rank:"Ранг",account:"Карточка профиля",rewards:"Достижения",order:"Порядок карточек спутника и заданий",moveUp:"Выше",moveDown:"Ниже",reset:"Восстановить главный экран",saved:"Сохранено",failed:"Не удалось сохранить",note:"Учебные кнопки остаются доступны. Украшения открываются за XP без его расходования.",collections:"Мои коллекции",collection:"Коллекция",all:"Все слова",name:"Название коллекции",create:"Создать",rename:"Переименовать",remove:"Удалить коллекцию",deleteConfirm:"Удалить коллекцию? Слова и прогресс сохранятся.",add:"Добавить в коллекцию",removeWord:"Убрать из коллекции",empty:"Создай первую коллекцию.",count:"слов",open:"Открыть словарь",limit:"До 30 коллекций, 1500 карточек в каждой.",noCollection:"Выбери коллекцию"},
en:{title:"Profile studio",frame:"Avatar frame",banner:"Banner decoration",titleChoice:"Title",home:"Home screen",kitsune:"Kitsune",challenges:"Daily quests",rank:"Rank",account:"Profile card",rewards:"Achievements",order:"Companion and quest card order",moveUp:"Move up",moveDown:"Move down",reset:"Restore home screen",saved:"Saved",failed:"Could not save",note:"Learning controls remain available. Cosmetics unlock with XP without spending it.",collections:"My collections",collection:"Collection",all:"All words",name:"Collection name",create:"Create",rename:"Rename",remove:"Delete collection",deleteConfirm:"Delete this collection? Words and progress are kept.",add:"Add to collection",removeWord:"Remove from collection",empty:"Create your first collection.",count:"entries",open:"Open dictionary",limit:"Up to 30 collections, 1500 cards per collection.",noCollection:"Choose a collection"},
ja:{title:"プロフィールスタジオ",frame:"アイコンの枠",banner:"バナーの装飾",titleChoice:"称号",home:"ホーム画面",kitsune:"キツネ",challenges:"毎日の課題",rank:"ランク",account:"プロフィールカード",rewards:"実績",order:"仲間と課題の順序",moveUp:"上へ",moveDown:"下へ",reset:"ホーム画面をリセット",saved:"保存しました",failed:"保存できませんでした",note:"学習機能はそのままです。XPを消費せずに装飾を解放します。",collections:"マイコレクション",collection:"コレクション",all:"全単語",name:"コレクション名",create:"作成",rename:"名前を変更",remove:"削除",deleteConfirm:"削除しますか？単語と進捗は残ります。",add:"コレクションに追加",removeWord:"コレクションから外す",empty:"最初のコレクションを作成しましょう。",count:"件",open:"辞書を開く",limit:"最大30コレクション、各1500件。",noCollection:"コレクションを選ぶ"}};
const t=()=>copy[lang()]||copy.ru,el=(tag,text="",cls="")=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
const btn=(text,fn)=>{const b=el("button",text,"secondary");b.type="button";b.onclick=fn;return b;};
function persist(fn){const old=state.profileStudio;if(!fn())return false;if(save()===false){if(old===undefined)delete state.profileStudio;else state.profileStudio=old;return false;}return true;}
function apply(){
 if(typeof state==="undefined")return;
 const p=api.normalize(state.profileStudio),look=api.active(state);
 for(const n of document.querySelectorAll(".profile-avatar,.quest-account-main img"))n.dataset.profileFrame=look.frame;
 for(const n of document.querySelectorAll(".profile-hero,.quest-account-cover"))n.dataset.profileBanner=look.banner;
 const title=q("n5ProfileTitleBadge");if(title){title.hidden=look.title==="none";const c=api.catalog.title.find(x=>x.id===look.title);title.textContent=c?.[lang()]||c?.ru||"";}
 for(const n of document.querySelectorAll("[data-profile-widget]"))n.toggleAttribute("data-studio-hidden",p.hidden.includes(n.dataset.profileWidget));
 const anchor=q("questDashboard");
 if(anchor?.parentElement)for(const k of p.order){const n=document.querySelector('[data-profile-widget="'+k+'"]');if(n&&n.parentElement===anchor.parentElement)anchor.parentElement.insertBefore(n,anchor);}
}
function mount(){
 const root=q("n5ProfileStudio");if(!root||typeof state==="undefined")return;
 const w=t(),p=api.normalize(state.profileStudio),look=api.active(state);
 const change=patch=>{const ok=persist(()=>api.update(state,patch));apply();mount();const s=q("n5ProfileStudioStatus");if(s)s.textContent=ok?w.saved:w.failed;};
 root.replaceChildren(el("h3",w.title));
 for(const [kind,label] of [["frame",w.frame],["title",w.titleChoice],["banner",w.banner]]){
  const group=el("div","","profile-studio-options");group.setAttribute("role","group");group.setAttribute("aria-label",label);root.append(el("h4",label),group);
  for(const item of api.catalog[kind]){const b=btn(item[lang()]||item.ru,()=>change({[kind]:item.id}));b.dataset.studioKind=kind;b.dataset.studioItem=item.id;b.disabled=!api.available(kind,item.id,state);b.setAttribute("aria-pressed",String(look[kind]===item.id));if(kind==="frame"){const preview=el("span","狐","profile-frame-preview");preview.dataset.profileFrame=item.id;preview.setAttribute("aria-hidden","true");b.prepend(preview);}if(kind==="banner"){const preview=el("span","","profile-banner-preview");preview.dataset.profileBanner=item.id;preview.setAttribute("aria-hidden","true");b.prepend(preview);}if(b.disabled)b.append(el("small",item.shop?"Sakura Shop · "+(window.n5QuestSakuraShop?.catalog.find(x=>x.id===item.shop)?.price||0)+" SC":item.xp+" XP"));group.append(b);}
 }
 root.append(el("h4",w.home),el("p",w.order));
 for(const k of api.widgetIds){const row=el("div","","profile-widget-setting"),label=el("label"),input=el("input");input.type="checkbox";input.checked=!p.hidden.includes(k);input.onchange=()=>change({hidden:input.checked?p.hidden.filter(x=>x!==k):[...p.hidden,k]});label.append(input,el("span",w[k]));row.append(label);
 if(api.orderIds.includes(k)){const i=p.order.indexOf(k),move=btn(i===0?w.moveDown:w.moveUp,()=>change({order:[...p.order].reverse()}));row.append(move);}root.append(row);}
 root.append(btn(w.reset,()=>change({hidden:[],order:api.orderIds})),el("small",w.note));const status=el("p");status.id="n5ProfileStudioStatus";status.setAttribute("role","status");root.append(status);
 const launch=btn(w.collections,()=>openDictionary());root.append(launch);
}
function openDictionary(){
 go("practice");const disclosure=q("n5ToolsDisclosure");if(disclosure)disclosure.open=true;const section=q("n5DictionarySection");if(section?.hidden)q("n5DictionaryOpen")?.click();window.n5QuestDictionaryUI?.render();section?.scrollIntoView({block:"start"});
}
function collectionControls(host,selected,onSelect,onUpdate){
 if(!host)return;const w=t(),rows=api.list(state),id=rows.some(x=>x.id===selected)?selected:"",current=rows.find(x=>x.id===id);
 const select=el("select");select.setAttribute("aria-label",w.collection);const all=el("option",w.all);all.value="";select.append(all);for(const c of rows){const o=el("option",c.name+" · "+c.words.length);o.value=c.id;select.append(o);}select.value=id;select.onchange=()=>onSelect(select.value);
 const name=el("input");name.type="text";name.maxLength=40;name.placeholder=w.name;name.setAttribute("aria-label",w.name);name.value=current?.name||"";
 const status=el("p");status.setAttribute("role","status");const run=(action,next)=>{if(persist(action)){onUpdate(next);return;}status.textContent=w.failed;};
 const create=btn(w.create,()=>{const key="c-"+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));run(()=>api.create(state,name.value,key),key);});
 const actions=el("div","","collection-actions");actions.append(create);if(current){actions.append(btn(w.rename,()=>run(()=>api.edit(state,id,{name:name.value}),id)),btn(w.remove,()=>{if(window.confirm(w.deleteConfirm))run(()=>api.edit(state,id,{deleted:true}),"");}));}
 host.replaceChildren(el("h4",w.collections),select,name,actions,el("small",rows.length? w.limit:w.empty+" "+w.limit),status);
}
function wordControls(host,word,onUpdate){
 if(!host)return;const w=t(),rows=api.list(state);if(!rows.length){host.append(el("small",w.empty));return;}
 const select=el("select");select.setAttribute("aria-label",w.collection);for(const c of rows){const o=el("option",c.name+(c.words.includes(word)?" ✓":""));o.value=c.id;select.append(o);}
 const b=btn("",()=>{const c=rows.find(x=>x.id===select.value);if(!c)return;const patch=c.words.includes(word)?{remove:word}:{add:word};if(persist(()=>api.edit(state,c.id,patch)))onUpdate();else status.textContent=w.failed;});const status=el("p");status.setAttribute("role","status");
 const refresh=()=>{const c=rows.find(x=>x.id===select.value);b.textContent=c?.words.includes(word)?w.removeWord:w.add;};select.onchange=refresh;refresh();host.append(select,b,status);
}
window.n5QuestProfileStudioUI={apply,mount,collectionControls,wordControls};
if(typeof document!=="undefined"){apply();mount();q("language")?.addEventListener("change",()=>{apply();mount();});window.addEventListener("pageshow",()=>{apply();mount();});}
})();
