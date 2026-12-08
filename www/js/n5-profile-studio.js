/* Profile cosmetics and independent word collections. Account state, no SRS mutations. */
(function(){"use strict";
const catalog={"frame":[{"id":"none","xp":0,"ru":"Обычная","en":"Classic","ja":"標準"},{"id":"sakura","xp":150,"ru":"Сакура","en":"Sakura","ja":"桜"},{"id":"moon","xp":500,"ru":"Лунная","en":"Moon","ja":"月"},{"id":"torii","xp":1200,"ru":"Тории","en":"Torii","ja":"鳥居"},{"id":"gold","xp":2500,"ru":"Золотая","en":"Golden","ja":"金"},{"id":"jade","xp":0,"shop":"jade","ru":"Нефритовая рамка","en":"Jade frame","ja":"翡翠の枠"}],"title":[{"id":"none","xp":0,"ru":"Без титула","en":"No title","ja":"称号なし"},{"id":"traveler","xp":0,"ru":"Путешественник","en":"Traveler","ja":"旅人"},{"id":"learner","xp":150,"ru":"Ученик сакуры","en":"Sakura learner","ja":"桜の学習者"},{"id":"guide","xp":500,"ru":"Знаток японского","en":"Japanese explorer","ja":"日本語探究者"},{"id":"guardian","xp":1200,"ru":"Хранитель знаний","en":"Knowledge guardian","ja":"知識の守護者"},{"id":"spirit","xp":2500,"ru":"Друг кицунэ","en":"Kitsune friend","ja":"狐の友"},{"id":"moonwalker","xp":0,"shop":"moonwalker","ru":"Лунный странник","en":"Moon wanderer","ja":"月の旅人"}],"banner":[{"id":"none","xp":0,"ru":"Исходный","en":"Original","ja":"標準"},{"id":"petals","xp":150,"ru":"Лепестки","en":"Petals","ja":"花びら"},{"id":"moon","xp":500,"ru":"Лунное сияние","en":"Moonlight","ja":"月光"},{"id":"gold","xp":1200,"ru":"Золотой орнамент","en":"Golden ornament","ja":"金の装飾"},{"id":"waves","xp":0,"shop":"waves","ru":"Морские волны","en":"Ocean waves","ja":"青海波"}]};
const widgetIds=["kitsune","challenges","rank","account","rewards"];
const orderIds=["kitsune","challenges"];
const stamp=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(Number(v)))):0;
const xp=p=>Math.max(0,Number.isFinite(Number(p?.xp))?Number(p.xp):0);
const cleanName=v=>Array.from(String(typeof v==="string"?v:"").replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,"").trim()).slice(0,40).join("");
const collectionId=v=>typeof v==="string"&&/^c-[a-z0-9-]{1,64}$/.test(v);
const wordId=v=>typeof v==="string"&&v.length>0&&v.length<=100&&!/[\u0000-\u001f]/.test(v)&&!["__proto__","constructor","prototype"].includes(v);
function normalize(v){
 v=v&&typeof v==="object"?v:{};
 const hidden=[...new Set(Array.isArray(v.hidden)?v.hidden.filter(x=>widgetIds.includes(x)):[])];
 const order=[...new Set([...(Array.isArray(v.order)?v.order.filter(x=>orderIds.includes(x)):[]),...orderIds])];
 const appearance=Object.fromEntries(Object.entries(catalog).map(([k,items])=>[k,items.some(x=>x.id===v[k])?v[k]:"none"]));
 const collections=Object.create(null);
 for(const [id,c] of Object.entries(v.collections&&typeof v.collections==="object"?v.collections:{}).filter(([id])=>collectionId(id)).sort(([a],[b])=>a.localeCompare(b)).slice(0,1000)){
  if(!c||typeof c!=="object")continue;
  const deleted=c.deleted===true,name=cleanName(c.name);
  if(!deleted&&!name)continue;
  collections[id]={name:deleted?"":name,words:deleted?[]:[...new Set(Array.isArray(c.words)?c.words.filter(wordId):[])].slice(0,1500),deleted,updatedAt:stamp(c.updatedAt)};
 }
 return {...appearance,hidden,order,updatedAt:stamp(v.updatedAt),collections};
}
function merge(a,b){
 const l=normalize(a),r=normalize(b),winner=l.updatedAt>=r.updatedAt?l:r,collections=Object.create(null);
 for(const id of new Set([...Object.keys(l.collections),...Object.keys(r.collections)])){
 const x=l.collections[id],y=r.collections[id];collections[id]=!y||x&&(x.updatedAt>y.updatedAt||x.updatedAt===y.updatedAt&&(x.deleted||!y.deleted))?x:y;
 }
 return normalize({...winner,collections});
}
function available(kind,id,p){return !!catalog[kind]?.some(c=>c.id===id&&(c.shop?window.n5QuestSakuraShop?.owns(p,c.shop):xp(p)>=c.xp));}
function active(p){const n=normalize(p?.profileStudio);return Object.fromEntries(Object.keys(catalog).map(k=>[k,available(k,n[k],p)?n[k]:"none"]));}
function update(p,patch,now=Date.now()){
 if(!p||!patch||typeof patch!=="object")return false;
 const old=normalize(p.profileStudio),next=normalize({...old,...active(p),...patch,collections:old.collections});
 if(Object.keys(catalog).some(k=>!available(k,next[k],p)))return false;
 if(JSON.stringify({...old,updatedAt:0})===JSON.stringify({...next,updatedAt:0}))return false;
 p.profileStudio={...next,updatedAt:Math.max(stamp(now),old.updatedAt+1)};return true;
}
function list(p){return Object.entries(normalize(p?.profileStudio).collections).filter(([,c])=>!c.deleted).map(([id,c])=>({id,...c})).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id));}
function create(p,name,id,now=Date.now()){
 if(!p||!collectionId(id)||!cleanName(name))return false;
 const n=normalize(p.profileStudio);
 if(n.collections[id]||Object.keys(n.collections).length>=1000||list(p).length>=30)return false;
 n.collections[id]={name:cleanName(name),words:[],deleted:false,updatedAt:stamp(now)};p.profileStudio=n;return true;
}
function edit(p,id,patch,now=Date.now()){
 if(!p||!collectionId(id))return false;
 const n=normalize(p.profileStudio),c=n.collections[id];if(!c||c.deleted)return false;
 const name=patch.name===undefined?c.name:cleanName(patch.name);if(!name)return false;
 const words=[...c.words];if(patch.add!==undefined){if(!wordId(patch.add)||words.includes(patch.add)||words.length>=1500)return false;words.push(patch.add);}
 if(patch.remove!==undefined){const i=words.indexOf(patch.remove);if(i<0)return false;words.splice(i,1);}
 const deleted=patch.deleted===true;
 if(!deleted&&name===c.name&&JSON.stringify(words)===JSON.stringify(c.words))return false;
 n.collections[id]={name:deleted?"":name,words:deleted?[]:words,deleted,updatedAt:Math.max(stamp(now),c.updatedAt+1)};p.profileStudio=n;return true;
}
function filter(p,id,entries){const c=list(p).find(x=>x.id===id);if(!c)return entries;const ids=new Set(c.words);return entries.filter(x=>ids.has(x.id));}
window.n5QuestProfileStudio=Object.freeze({catalog,widgetIds,orderIds,normalize,merge,available,active,update,list,create,edit,filter});
})();
