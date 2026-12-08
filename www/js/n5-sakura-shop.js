/* Cosmetic-only currency. Derived rewards and deterministic, mergeable purchase requests.
 No monetary value, payments or extra XP. Never trusts a saved balance. */
(function(){"use strict";
const catalog=Object.freeze([{"id":"indigo","slot":"outfit","item":"indigo","price":35,"ru":"Хаори индиго","en":"Indigo haori","ja":"藍色の羽織","asset":"outfit-indigo"},{"id":"fireflies","slot":"effect","item":"fireflies","price":45,"ru":"Светлячки","en":"Fireflies","ja":"蛍","asset":"effect-fireflies"},{"id":"lotus","slot":"mat","item":"lotus","price":30,"ru":"Лотосовое ложе","en":"Lotus bed","ja":"蓮の寝床","asset":"room-mat-lotus"},{"id":"maple","slot":"plant","item":"maple","price":40,"ru":"Осенний клён","en":"Autumn maple","ja":"紅葉","asset":"room-plant-maple"},{"id":"star","slot":"lamp","item":"star","price":45,"ru":"Звёздный фонарь","en":"Star lantern","ja":"星の灯り","asset":"room-lamp-star"},{"id":"daruma","slot":"decor","item":"daruma","price":25,"ru":"Дарума","en":"Daruma","ja":"だるま","asset":"room-decor-daruma"},{"id":"jade","slot":"frame","item":"jade","price":35,"ru":"Нефритовая рамка","en":"Jade frame","ja":"翡翠の枠"},{"id":"waves","slot":"banner","item":"waves","price":40,"ru":"Морские волны","en":"Ocean waves","ja":"青海波"},{"id":"moonwalker","slot":"title","item":"moonwalker","price":50,"ru":"Лунный странник","en":"Moon wanderer","ja":"月の旅人"}].map(Object.freeze));
const itemById=id=>catalog.find(i=>i.id===id);
const amount=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(100000000,Math.floor(Number(v)))):0;
const stamp=v=>Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):0;
function rewards(p){
 const lessons=new Set(Array.isArray(p?.done)?p.done:[]).size;
 const reviews=Object.values(p?.reviewCards||{}).filter(v=>v&&typeof v==="object").length;
 const dialogues=Object.values(p?.dialogueBest||{}).filter(v=>v===3).length;
 const medals=p?.challenges?.earned||{};
 return [{id:"xp",coins:Math.floor(amount(p?.xp)/10)},{id:"first",coins:lessons>=1?15:0},{id:"five",coins:lessons>=5?25:0},{id:"twenty",coins:lessons>=20?60:0},{id:"reviews",coins:reviews>=50?20:0},{id:"dialogues",coins:dialogues>=3?30:0},{id:"daily",coins:medals.daily===true?20:0},{id:"weekly",coins:medals.weekly===true?50:0}];
}
function normalize(v){
 const orders=Object.create(null);
 for(const item of catalog){const r=v?.orders?.[item.id];if(!r||typeof r!=="object")continue;
 const at=stamp(r.at),updatedAt=stamp(r.updatedAt);
 if(at<=0||updatedAt<at)continue;
 orders[item.id]={at,updatedAt,cancelled:r.cancelled===true};}
 return {orders};
}
function merge(a,b){
 const x=normalize(a),y=normalize(b),orders=Object.create(null);
 for(const item of catalog){const l=x.orders[item.id],r=y.orders[item.id];if(!l&&!r)continue;
 if(!l||!r){orders[item.id]=l||r;continue;}
 // A cancellation is a tombstone. Re-purchasing requires a newer explicit request.
 if(l.cancelled||r.cancelled)orders[item.id]=l.updatedAt>r.updatedAt?l:r.updatedAt>l.updatedAt?r:l.cancelled?l:r;
 else orders[item.id]=l.at<r.at?l:r.at<l.at?r:l.updatedAt>=r.updatedAt?l:r;
 }
 return {orders};
}
function status(p){
 const earned=rewards(p).reduce((sum,r)=>sum+r.coins,0),orders=normalize(p?.sakuraShop).orders;
 const requests=Object.entries(orders).filter(([,v])=>!v.cancelled).sort(([a,x],[b,y])=>x.at-y.at||a.localeCompare(b));
 let balance=earned,blocked=false;const owned=[],pending=[];
 for(const [id] of requests){const price=itemById(id).price;if(blocked||price>balance){blocked=true;pending.push(id);}else{owned.push(id);balance-=price;}}
 return {earned,spent:earned-balance,balance,owned,pending,rewards:rewards(p)};
}
function owns(p,id){return !!itemById(id)&&status(p).owned.includes(id);}
function buy(p,id,now=Date.now()){
 if(!p)return false;const item=itemById(id),s=status(p);if(!item||s.pending.length||s.owned.includes(id)||s.balance<item.price)return false;
 const n=normalize(p.sakuraShop),prev=n.orders[id],at=Math.max(1,stamp(now),(prev?.updatedAt||0)+1);
 if(!Number.isSafeInteger(at))return false;
 n.orders[id]={at,updatedAt:at,cancelled:false};p.sakuraShop=n;return true;
}
function cancelPending(p,id,now=Date.now()){
 if(!p||!status(p).pending.includes(id))return false;const n=normalize(p.sakuraShop),r=n.orders[id],updatedAt=Math.max(stamp(now),r.updatedAt+1);
 if(!Number.isSafeInteger(updatedAt))return false;
 n.orders[id]={...r,updatedAt,cancelled:true};p.sakuraShop=n;return true;
}
window.n5QuestSakuraShop=Object.freeze({catalog,rewards,normalize,merge,status,owns,buy,cancelPending});
})();
