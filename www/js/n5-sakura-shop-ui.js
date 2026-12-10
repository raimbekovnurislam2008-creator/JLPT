/* Shop, inventory and derived achievement rewards. No payment integration. */
(function(){"use strict";
const api=window.n5QuestSakuraShop,q=id=>document.getElementById(id),lang=()=>q("language")?.value||"ru";
const copy={
ru:{title:"Sakura Shop",intro:"Косметические награды за обучение. Реальные деньги не нужны.",balance:"Доступно",earned:"Заработано",spent:"Потрачено",catalog:"Коллекция магазина",inventory:"Инвентарь",rewards:"Как получить монеты",all:"Все предметы",owned:"Мои предметы",buy:"Получить за",unavailable:"Не хватает монет",purchased:"В инвентаре",pending:"Ожидает монет",cancel:"Отменить заявку",empty:"Пока нет предметов",saved:"Предмет получен!",error:"Не удалось сохранить покупку",cancelled:"Заявка отменена",queue:"При одновременных покупках на разных устройствах заявки обрабатываются по очереди. Ожидающую заявку можно отменить; она выполнится автоматически при достаточном балансе.",equip:"Выбрать образ",profile:"Настроить профиль",xp:"1 монета за каждые 10 XP",first:"Первый урок",five:"5 уроков",twenty:"20 уроков",reviews:"50 карточек повторения",dialogues:"3 успешных диалога",daily:"Первое дневное достижение",weekly:"Первое недельное достижение",note:"Награды за достижения начисляются один раз. XP не списывается. Ранее открытые предметы по-прежнему бесплатны.",confirm:"Получить предмет за"},
en:{title:"Sakura Shop",intro:"Cosmetic rewards for learning. No real money.",balance:"Available",earned:"Earned",spent:"Spent",catalog:"Shop collection",inventory:"Inventory",rewards:"How to earn coins",all:"All items",owned:"My items",buy:"Get for",unavailable:"Not enough coins",purchased:"In inventory",pending:"Awaiting coins",cancel:"Cancel request",empty:"No items yet",saved:"Item acquired!",error:"Could not save purchase",cancelled:"Request cancelled",queue:"Concurrent purchases on different devices are processed in order. Cancel a pending request or it will complete automatically when sufficient coins are available.",equip:"Customize companion",profile:"Customize profile",xp:"1 coin per 10 XP",first:"First lesson",five:"5 lessons",twenty:"20 lessons",reviews:"50 review cards",dialogues:"3 completed dialogues",daily:"First daily achievement",weekly:"First weekly achievement",note:"Achievement rewards are granted once. XP is never spent. Previous XP items remain free.",confirm:"Get item for"},
ja:{title:"桜ショップ",intro:"学習で獲得する装飾品です。現金は不要です。",balance:"残高",earned:"獲得",spent:"使用",catalog:"ショップ",inventory:"持ち物",rewards:"コインの獲得方法",all:"全アイテム",owned:"持ち物",buy:"交換",unavailable:"コイン不足",purchased:"所持済み",pending:"コイン待ち",cancel:"申請を取り消す",empty:"アイテムはまだありません",saved:"獲得しました！",error:"保存できませんでした",cancelled:"取り消しました",queue:"複数端末の同時交換は順番に処理します。待機中の申請は取り消せます。残高が足りると自動で交換されます。",equip:"着せ替え",profile:"プロフィール設定",xp:"10 XPごとに1コイン",first:"最初のレッスン",five:"5レッスン",twenty:"20レッスン",reviews:"復習カード50枚",dialogues:"会話3つ",daily:"初回の毎日実績",weekly:"初回の週間実績",note:"実績報酬は1回だけ。XPは消費されません。既存のアイテムは無料です。",confirm:"アイテムを交換"}};
const t=()=>copy[lang()]||copy.ru,el=(tag,text="",cls="")=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;};
const btn=(text,fn)=>{const b=el("button",text,"secondary");b.type="button";b.onclick=fn;return b;};
let view="all";
function render(message=""){
 const root=q("n5SakuraShop");if(!root||typeof state==="undefined")return;
 if(root.closest("details")&&!root.closest("details").open)return;
 const w=t(),s=api.status(state);
 const act=(fn,success)=>{const old=state.sakuraShop;if(!fn()){render(w.error);return;}if(save()===false){if(old===undefined)delete state.sakuraShop;else state.sakuraShop=old;render(w.error);return;}window.n5QuestProfileStudioUI?.apply();window.n5QuestProfileStudioUI?.mount();window.n5QuestKitsuneUI?.render(true);render(success);};
 root.replaceChildren(el("h3",w.title),el("p",w.intro));
 const hero=window.n5QuestKitsuneArt?.source("fox-ceremonial","");if(hero){const art=document.createElement("img");art.className="sakura-shop-mascot";art.loading="lazy";art.decoding="async";art.src=hero;art.alt="";root.prepend(art);}
 const wallet=el("div","","sakura-wallet");wallet.append(el("span",w.balance),el("strong",s.balance+" SC"),el("small",w.earned+": "+s.earned+" · "+w.spent+": "+s.spent));root.append(wallet);
 const rewards=el("details"),summary=el("summary",w.rewards);rewards.append(summary);
 for(const r of s.rewards){const row=el("div","","sakura-reward");row.append(el("span",w[r.id]),el("strong","+"+r.coins+" SC"));rewards.append(row);}rewards.append(el("small",w.note));root.append(rewards);
 const tabs=el("div","","sakura-tabs");for(const [id,label] of [["all",w.all],["owned",w.owned]]){const b=btn(label,()=>{view=id;render();});b.setAttribute("aria-pressed",String(view===id));tabs.append(b);}root.append(tabs);
 if(s.pending.length)root.append(el("p",w.queue,"sakura-pending-note"));
 const list=el("div","","sakura-shop-grid"),items=api.catalog.filter(i=>view==="all"||s.owned.includes(i.id)||s.pending.includes(i.id));
 if(!items.length)list.append(el("p",w.empty));
 for(const i of items){const card=el("article","","sakura-item"),owned=s.owned.includes(i.id),pending=s.pending.includes(i.id);
 const whole=["outfit","mat","accessory"].includes(i.slot)?window.n5QuestKitsuneChibi?.preview({outfit:"none",accessory:"plain",mat:"none",[i.slot]:i.item}):null;
 if(whole)card.append(whole);
 else if(i.asset){const img=document.createElement("img");img.loading="lazy";img.decoding="async";img.src=window.n5QuestKitsuneArt?.source(i.asset,"assets/kitsune/"+i.asset+".svg")||"assets/kitsune/"+i.asset+".svg";img.alt="";img.width=100;img.height=75;card.append(img);}
 else{const preview=el("span",i.slot==="title"?"月":i.slot==="frame"?"狐":"波","sakura-item-preview");if(i.slot==="frame")preview.dataset.profileFrame=i.item;if(i.slot==="banner")preview.dataset.profileBanner=i.item;card.append(preview);}
 card.append(el("strong",i[lang()]||i.ru),el("small",owned?w.purchased:pending?w.pending:i.price+" SC"));
 let b;
 if(owned){b=btn(["frame","banner","title"].includes(i.slot)?w.profile:w.equip,()=>{if(["frame","banner","title"].includes(i.slot))window.n5QuestCompactUI?.reveal("n5ProfileStudio");else window.n5QuestKitsuneUI?.open("profile");});}
 else if(pending)b=btn(w.cancel,()=>act(()=>api.cancelPending(state,i.id),w.cancelled));
 else{b=btn(w.buy+" "+i.price+" SC",()=>{if(window.confirm(w.confirm+" "+i.price+" SC?"))act(()=>api.buy(state,i.id),w.saved);});b.disabled=s.pending.length>0||s.balance<i.price;if(b.disabled)b.textContent=w.unavailable;}
 card.append(b);list.append(card);}
 root.append(list);const status=el("p",message);status.setAttribute("role","status");root.append(status);
}
window.n5QuestSakuraShopUI={render};
if(typeof document!=="undefined"){q("n5SakuraShop")?.closest("details")?.addEventListener("toggle",()=>{if(q("n5SakuraShop")?.closest("details")?.open)render();});render();q("language")?.addEventListener("change",()=>render());window.addEventListener("pageshow",()=>render());}
})();
