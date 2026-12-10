/* Companion UI. Uses DOM textContent and packaged original artwork only. */
(function(){"use strict";
const api=window.n5QuestKitsune;
const copy={
ru:{name:"Кицунэ",title:"Твой спутник",level:"Уровень дружбы",look:"Аксессуары",open:"Открыть спутника",next:"До следующего уровня",max:"Все уровни дружбы открыты",locked:"Откроется на уровне",active:"Выбрано",welcome:"こんにちは！ Когда будешь готов, продолжим учиться.",encourage:"いいね！ Отличное начало. Продолжай в своём темпе.",celebrate:"おめでとう！ Сегодняшняя цель достигнута!",note:"Дружба растёт вместе с твоим учебным XP. Аксессуары бесплатны."},
en:{name:"Kitsune",title:"Your companion",level:"Friendship level",look:"Accessories",open:"Meet your companion",next:"Until next level",max:"All friendship levels unlocked",locked:"Unlocks at level",active:"Selected",welcome:"こんにちは！ Let's study when you're ready.",encourage:"いいね！ Great start. Keep going at your own pace.",celebrate:"おめでとう！ Today's goal is complete!",note:"Friendship grows with your learning XP. Accessories are free."},
ja:{name:"キツネ",title:"学習の仲間",level:"なかよしレベル",look:"アクセサリー",open:"仲間を見る",next:"次のレベルまで",max:"すべてのレベルが解放されました",locked:"解放レベル",active:"選択中",welcome:"こんにちは！ 準備ができたら勉強しよう。",encourage:"いいね！ 自分のペースで続けよう。",celebrate:"おめでとう！ 今日の目標達成！",note:"学習XPでなかよしレベルが上がります。アクセサリーは無料です。"}
};

const roomCopy={
 ru:{title:"Комната кицунэ",intro:"Твой маленький японский хранитель. Сделай его по-настоящему своим.",custom:"Создай свой образ",name:"Имя спутника",palette:"Цветовая палитра",habitat:"Фон комнаты",save:"Сохранить образ",reset:"Сбросить образ",back:"Назад",open:"Настроить кицунэ",saved:"Образ сохранён!",failed:"Не удалось сохранить. Попробуй ещё раз.",unchanged:"Образ уже сохранён.",palettes:["Сакура","Золотой","Лунный","Снежный"],habitats:["Сад сакуры","Ворота тории","Лунная ночь","Гора Фудзи"]},
 en:{title:"Kitsune room",intro:"Make your little Japanese guardian truly yours.",custom:"Create your look",name:"Companion name",palette:"Color palette",habitat:"Room background",save:"Save look",reset:"Reset look",back:"Back",open:"Customize kitsune",saved:"Look saved!",failed:"Could not save. Try again.",unchanged:"Already saved.",palettes:["Sakura","Golden","Moonlight","Snow"],habitats:["Sakura garden","Torii gate","Moonlit night","Mount Fuji"]},
 ja:{title:"狐の部屋",intro:"小さな守り狐を自分だけの姿に。",custom:"着せ替え",name:"仲間の名前",palette:"カラーパレット",habitat:"部屋の背景",save:"保存する",reset:"初期状態に戻す",back:"戻る",open:"狐をカスタマイズ",saved:"保存しました！",failed:"保存できませんでした。もう一度お試しください。",unchanged:"保存済みです。",palettes:["桜","金色","月光","雪"],habitats:["桜の庭","鳥居","月夜","富士山"]}
};
const q=id=>document.getElementById(id),language=()=>document.querySelector("#language")?.value||"ru";
const words=()=>roomCopy[language()]||roomCopy.ru;
let last="",draft=null,returnPage="home";
function text(id,value){const el=q(id);if(el)el.textContent=value;}
function day(){return typeof today==="function"?today():new Date().toISOString().slice(0,10);}
const wardrobeCopy={ru:{outfit:"Гардероб",effect:"Магические эффекты",animation:"Анимация",count:"Открыто предметов",note:"Одежда, аксессуары и эффекты сочетаются. Все предметы открываются за учебный XP."},en:{outfit:"Wardrobe",effect:"Magic effects",animation:"Animation",count:"Items unlocked",note:"Combine outfits, accessories and effects. All items unlock with learning XP."},ja:{outfit:"衣装",effect:"魔法の効果",animation:"アニメーション",count:"解放済み",note:"衣装と装飾と効果を組み合わせられます。学習XPで解放します。"}};
function art(id,p,mood){
 const img=q(id);if(!img)return;
 const wrap=img.closest(".kitsune-avatar-stack");if(!wrap)return;
 const painter=window.n5QuestKitsuneArt;
 if(painter?.paintAvatar(wrap,p)){img.dataset.mood=mood;wrap.dataset.motion=p.animation==="auto"?(mood==="celebrate"?"playful":"calm"):p.animation;painter.bindCompanion(wrap);return;}
 const source="assets/kitsune/"+p.accessory+".svg";if(img.getAttribute("src")!==source)img.src=source;
 img.dataset.palette=p.palette;img.dataset.mood=mood;wrap.dataset.motion=p.animation==="auto"?(mood==="celebrate"?"playful":mood==="encourage"?"calm":"calm"):p.animation;
 for(const kind of ["outfit","effect"]){const layer=wrap.querySelector("[data-kitsune-layer="+kind+"]");if(!layer)continue;const item=p[kind];layer.hidden=!item||item==="none";if(!layer.hidden){const src="assets/kitsune/"+kind+"-"+item+".svg";if(layer.getAttribute("src")!==src)layer.src=src;}else layer.removeAttribute("src");}
}
function current(){const p=api.normalize(state.companion),s=api.status(state,day());return {...p,accessory:s.active,...s.look};}
function option(host,id,label,selected,locked,action,kind){
 if(!host)return;const b=document.createElement("button"),detail=document.createElement("small");
 b.type="button";b.className="kitsune-room-option";b.dataset.kitsuneItem=id;b.disabled=Boolean(locked);b.setAttribute("aria-pressed",String(selected));
 const slot=kind==="room-mat"?"mat":kind,whole=["outfit","accessory","mat"].includes(slot)?window.n5QuestKitsuneChibi?.preview({...draft,[slot]:id}):null;
 const raster=window.n5QuestKitsuneArt?.thumbnail(kind,id,"");if(whole){b.append(whole);}else if(raster){const img=document.createElement("img");img.loading="lazy";img.decoding="async";img.src=raster;img.dataset.raster="true";img.alt="";img.width=96;img.height=80;b.append(img);}
 else if(kind==="accessory"){const img=document.createElement("img");img.loading="lazy";img.decoding="async";img.src="assets/kitsune/"+id+".svg";img.alt="";img.width=56;img.height=56;b.append(img);}
 else if((kind==="outfit"||kind==="effect"||kind.startsWith("room-")&&kind!=="room-layout")&&id!=="none"){const img=document.createElement("img");img.loading="lazy";img.decoding="async";img.src="assets/kitsune/"+kind+"-"+id+".svg";img.alt="";img.width=56;img.height=56;b.append(img);}
 else {const swatch=document.createElement("span");swatch.className="kitsune-swatch";swatch.setAttribute("data-"+kind,id);swatch.setAttribute("aria-hidden","true");b.append(swatch);}
 const title=document.createElement("span");title.textContent=label;b.append(title);
 if(locked){detail.textContent=locked;b.append(detail);}
 b.addEventListener("click",action);host.append(b);
}
const furnitureCopy={ru:{title:"Обстановка комнаты",mat:"Место для отдыха",plant:"Растения",lamp:"Освещение",decor:"Мебель и декор",layout:"Расстановка",count:"Открыто предметов",reset:"Убрать только декор",undo:"Отменить изменения",note:"Выбирай место отдыха: кицунэ будет сидеть на нём в выбранной одежде. Перемещай его вместе с местом отдыха, а растения, фонари и декор — отдельно. Сохрани образ, чтобы сохранить комнату."},en:{title:"Furnish your room",mat:"Resting place",plant:"Plants",lamp:"Lighting",decor:"Furniture and decor",layout:"Arrangement",count:"Items unlocked",reset:"Clear room decorations",undo:"Discard changes",note:"Choose a resting place: Kitsune sits on it in the selected outfit. Move Kitsune and the seat together, and other furnishings separately. Save your look to keep the room."},ja:{title:"部屋の模様替え",mat:"休む場所",plant:"植物",lamp:"照明",decor:"家具と飾り",layout:"配置",count:"解放済み",reset:"飾りだけを外す",undo:"変更を取り消す",note:"衣装と座る場所を選びます。狐と座る場所は一緒に、ほかの家具は別々に動かせます。保存すると部屋に反映されます。"}};
function roomPreview(){
 const scene=q("kitsuneRoomScene");if(!scene||!draft)return;
 const painter=window.n5QuestKitsuneArt;
 if(painter?.paintScene(scene,draft,(kind,next)=>{draft.roomPositions={...api.roomPositions(draft.roomPositions),[kind]:next};draftStatus();text("kitsuneRoomFeedback","");},(kind,item)=>{const entry=api.furniture[kind]?.find(x=>x.id===item),lang=language();return (entry?.[lang]||entry?.ru||item)+" · "+(lang==="en"?"Move with arrows or drag":lang==="ja"?"矢印キーまたはドラッグで移動":"Перемещение: перетащи или используй стрелки");})){return;}
 scene.dataset.layout=draft.layout;
 scene.dataset.lamp=draft.lamp;
 for(const kind of ["mat","plant","lamp","decor"]){const img=q("kitsune-room-"+kind);if(!img)continue;const value=draft[kind];img.hidden=!value||value==="none";if(img.hidden)img.removeAttribute("src");else{const src="assets/kitsune/room-"+kind+"-"+value+".svg";if(img.getAttribute("src")!==src)img.src=src;}}
}
function shopLocked(kind,item,s,t){if(api.available(kind,item.id,s.level,state))return "";return item.shop?"Sakura Shop · "+(window.n5QuestSakuraShop?.catalog.find(x=>x.id===item.shop)?.price||0)+" SC":t.locked+" "+item.level;}
function roomControls(lang,s,t){
 const wc=furnitureCopy[lang]||furnitureCopy.ru;
 for(const [id,value] of Object.entries({kitsuneFurnitureTitle:wc.title,kitsuneFurnitureNote:wc.note,kitsuneFurnitureReset:wc.reset,kitsuneDraftUndo:wc.undo}))text(id,value);
 const all=Object.entries(api.furniture).filter(([k])=>k!=="layout").flatMap(([,v])=>v.filter(x=>x.id!=="none"));text("kitsuneFurnitureCount",wc.count+": "+all.filter(x=>x.shop?window.n5QuestSakuraShop?.owns(state,x.shop):x.level<=s.level).length+" / "+all.length);
 for(const kind of Object.keys(api.furniture)){const host=q("kitsune-room-"+kind+"-choices");if(!host)continue;text("kitsune-room-"+kind+"-title",wc[kind]);host.replaceChildren();for(const item of api.furniture[kind])option(host,item.id,item[lang]||item.ru,draft[kind]===item.id,shopLocked(kind,item,s,t),()=>{draft[kind]=item.id;controls();preview();text("kitsuneRoomFeedback","");},"room-"+kind);}
}
function lookKey(value){const normalized=api.normalize(value);delete normalized.updatedAt;return JSON.stringify(normalized);}
function draftStatus(){if(!draft)return;const status=q("kitsuneDraftStatus");if(!status)return;const dirty=lookKey(draft)!==lookKey(current()),lang=language(),labels=lang==="en"?["Saved look","Unsaved changes"]:lang==="ja"?["保存済み","未保存の変更"]:["Образ сохранён","Есть несохранённые изменения"];status.textContent=labels[Number(dirty)];status.dataset.dirty=String(dirty);}
function selectedLabel(items,id,lang){const item=items.find(x=>x.id===id);return item?.[lang]||item?.ru||"";}
function preview(){
 if(!draft)return;const t=copy[language()]||copy.ru,r=words(),s=api.status(state,day());
 art("kitsuneRoomArt",draft,s.mood);q("kitsuneRoomScene").dataset.habitat=draft.habitat;roomPreview();
 text("kitsunePreviewName",draft.name.trim()||t.name);text("kitsunePreviewMood",t[s.mood]);text("kitsunePreviewLevel",t.level+" "+s.level);
 text("kitsuneSceneTag",r.habitats[api.habitats.indexOf(draft.habitat)]);q("kitsuneRoomProgress").value=s.percent;text("kitsuneRoomNext",s.next?t.next+": "+s.remaining+" XP":t.max);
 text("kitsuneSceneSelection",[r.palettes[api.palettes.indexOf(draft.palette)],r.habitats[api.habitats.indexOf(draft.habitat)]].filter(Boolean).join(" · "));
 text("kitsuneAccessorySelection",selectedLabel(api.cosmetics,draft.accessory,language()));text("kitsuneWardrobeSelection",selectedLabel(api.wardrobe.outfit,draft.outfit,language()));text("kitsuneFurnitureSelection",selectedLabel(api.furniture.mat,draft.mat,language()));draftStatus();
}
function controls(){
 if(!draft)return;const lang=language(),t=copy[lang]||copy.ru,r=words(),s=api.status(state,day());
 const focused=document.activeElement?.closest?.(".kitsune-room-option"),focusHost=focused?.parentElement?.id,focusItem=focused?.dataset.kitsuneItem;
 for(const [id,value] of Object.entries({kitsuneRoomTitle:r.title,kitsuneRoomIntro:r.intro,kitsuneCustomizeTitle:r.custom,kitsuneNameLabel:r.name,kitsunePaletteTitle:r.palette,kitsuneHabitatTitle:r.habitat,kitsuneRoomSave:r.save,kitsuneRoomReset:r.reset,kitsuneRoomBack:r.back,n5KitsuneAccessories:t.look,n5KitsuneNote:t.note}))text(id,value);
 q("kitsuneRoomName").placeholder=t.name;
 for(const [kind,ids,labels,hostId] of [["palette",api.palettes,r.palettes,"kitsunePaletteChoices"],["habitat",api.habitats,r.habitats,"kitsuneHabitatChoices"]]){
  const host=q(hostId);host.replaceChildren();ids.forEach((id,i)=>option(host,id,labels[i],draft[kind]===id,"",()=>{draft[kind]=id;controls();preview();text("kitsuneRoomFeedback","");},kind));
 }
 roomControls(lang,s,t);
 const wc=wardrobeCopy[lang]||wardrobeCopy.ru;
 for(const kind of ["outfit","effect","animation"]){const host=q("kitsune-"+kind+"-choices");text("kitsune-"+kind+"-title",wc[kind]);if(!host)continue;host.replaceChildren();for(const item of api.wardrobe[kind])option(host,item.id,item[lang]||item.ru,draft[kind]===item.id,shopLocked(kind,item,s,t),()=>{draft[kind]=item.id;controls();preview();text("kitsuneRoomFeedback","");},kind);}
 const all=Object.values(api.wardrobe).flat().filter(x=>!["none","auto","calm"].includes(x.id));text("kitsuneWardrobeCount",wc.count+": "+all.filter(x=>x.shop?window.n5QuestSakuraShop?.owns(state,x.shop):x.level<=s.level).length+" / "+all.length);text("kitsuneWardrobeNote",wc.note);
 const host=q("n5KitsuneChoices");host.replaceChildren();
 for(const c of api.cosmetics)option(host,c.id,c[lang]||c.ru,draft.accessory===c.id,c.level>s.level?t.locked+" "+c.level:"",()=>{draft.accessory=c.id;controls();preview();text("kitsuneRoomFeedback","");},"accessory");
 if(focusHost&&focusItem){const next=[...q(focusHost)?.querySelectorAll("button[data-kitsune-item]")||[]].find(b=>b.dataset.kitsuneItem===focusItem&&!b.disabled);next?.focus({preventScroll:true});}
}
function render(force=false){
 if(typeof state==="undefined"||!q("n5KitsunePanel"))return;
 const lang=language(),t=copy[lang]||copy.ru,r=words(),s=api.status(state,day()),p=current();
 const key=JSON.stringify([lang,s.xp,p,s.mood]);if(!force&&last===key)return;last=key;
 text("n5KitsuneTitle",t.title);text("n5KitsuneName",p.name||t.name);text("n5KitsuneHomeName",p.name||t.name);text("n5KitsuneLevel",t.level+" "+s.level+" · "+s.current[lang]);text("n5KitsuneHomeLevel",t.level+" "+s.level);
 text("n5KitsuneMood",t[s.mood]);text("n5KitsuneHomeMood",t[s.mood]);text("n5KitsuneOpen",r.open);text("n5KitsuneProfileOpen",r.open);
 text("n5KitsuneNext",s.next?t.next+": "+s.remaining+" XP":t.max);
 const meter=q("n5KitsuneProgress");meter.value=s.percent;meter.setAttribute("aria-label",t.level+" "+s.level);
 for(const id of ["n5KitsuneArt","n5KitsuneHomeArt"])art(id,p,s.mood);
 if(draft&&q("page-kitsune")?.classList.contains("active")){controls();preview();}
}
function open(from="home"){
 if(typeof state==="undefined")return;
 returnPage=from==="profile"?"profile":"home";draft=current();q("kitsuneRoomName").value=draft.name;text("kitsuneRoomFeedback","");controls();preview();go("kitsune");
}
function close(){draft=null;go(returnPage);}
function commit(){
 if(!draft)return;const old=state.companion,changed=api.customize(state,draft);
 if(!changed){text("kitsuneRoomFeedback",words().unchanged);return;}
 if(save()===false){if(old===undefined)delete state.companion;else state.companion=old;render(true);text("kitsuneRoomFeedback",words().failed);return;}
 draft=current();q("kitsuneRoomName").value=draft.name;render(true);text("kitsuneRoomFeedback",words().saved);
}
function init(){
 q("n5KitsuneOpen")?.addEventListener("click",()=>open("home"));q("n5KitsuneProfileOpen")?.addEventListener("click",()=>open("profile"));
 q("kitsuneRoomBack")?.addEventListener("click",close);q("kitsuneRoomSave")?.addEventListener("click",commit);
 q("kitsuneRoomName")?.addEventListener("input",()=>{if(draft){draft.name=q("kitsuneRoomName").value;preview();text("kitsuneRoomFeedback","");}});
 q("kitsuneFurnitureReset")?.addEventListener("click",()=>{if(!draft)return;for(const kind of Object.keys(api.furniture))draft[kind]=api.furniture[kind][0].id;draft.roomPositions=api.roomPositions(null);controls();preview();text("kitsuneRoomFeedback","");});
 q("kitsuneDraftUndo")?.addEventListener("click",()=>{if(!draft)return;draft=current();q("kitsuneRoomName").value=draft.name;controls();preview();text("kitsuneRoomFeedback","");});
 q("kitsuneRoomReset")?.addEventListener("click",()=>{draft=api.normalize({});q("kitsuneRoomName").value="";controls();preview();text("kitsuneRoomFeedback","");});
 document.querySelector("#language")?.addEventListener("change",()=>render(true));
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)render();});
 if(typeof window.renderStats==="function"){const original=window.renderStats;window.renderStats=function(...args){const result=original.apply(this,args);render();return result;};}
 window.addEventListener("pageshow",()=>render(true));render(true);
}
window.n5QuestKitsuneUI={render,open,close,title:()=>words().title};
if(typeof document!=="undefined")init();
})();
