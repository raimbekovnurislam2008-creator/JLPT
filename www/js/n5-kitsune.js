/* Kitsune companion: progression derived from existing earned XP.
 * Cosmetic selection is additive; no XP is consumed or awarded. */
(function(){"use strict";
const stages=Object.freeze([{"id":"bud","xp":0,"ru":"Первая встреча","en":"First meeting","ja":"出会い"},{"id":"friend","xp":150,"ru":"Друг","en":"Friend","ja":"友達"},{"id":"guide","xp":500,"ru":"Проводник","en":"Guide","ja":"案内役"},{"id":"guardian","xp":1200,"ru":"Хранитель","en":"Guardian","ja":"守り狐"},{"id":"spirit","xp":2500,"ru":"Дух сакуры","en":"Sakura spirit","ja":"桜の精"}].map(Object.freeze)),cosmetics=Object.freeze([{"id":"plain","level":1,"ru":"Без аксессуара","en":"No accessory","ja":"装飾なし"},{"id":"ribbon","level":2,"ru":"Лента сакуры","en":"Sakura ribbon","ja":"桜のリボン"},{"id":"bell","level":3,"ru":"Золотой колокольчик","en":"Golden bell","ja":"金の鈴"},{"id":"flower","level":4,"ru":"Венок сакуры","en":"Sakura crown","ja":"桜の冠"},{"id":"halo","level":5,"ru":"Сияние духа","en":"Spirit halo","ja":"狐の光"}].map(Object.freeze));
const palettes=Object.freeze(["sakura","gold","moon","snow"]),habitats=Object.freeze(["garden","torii","moon","fuji"]);
const wardrobe=Object.freeze(Object.fromEntries(Object.entries({"outfit":[{"id":"none","level":1,"ru":"Без одежды","en":"No outfit","ja":"衣装なし"},{"id":"scarf","level":2,"ru":"Шарф сакуры","en":"Sakura scarf","ja":"桜のマフラー"},{"id":"haori","level":3,"ru":"Хаори хранителя","en":"Guardian haori","ja":"守り狐の羽織"},{"id":"festival","level":4,"ru":"Праздничный наряд","en":"Festival outfit","ja":"祭りの衣装"},{"id":"celestial","level":5,"ru":"Небесная мантия","en":"Celestial mantle","ja":"天の羽衣"}],"effect":[{"id":"none","level":1,"ru":"Без эффекта","en":"No effect","ja":"効果なし"},{"id":"petals","level":2,"ru":"Лепестки сакуры","en":"Sakura petals","ja":"桜吹雪"},{"id":"moonfire","level":3,"ru":"Лунные огоньки","en":"Moon flames","ja":"月の狐火"},{"id":"starlight","level":4,"ru":"Звёздная пыль","en":"Stardust","ja":"星のきらめき"},{"id":"aura","level":5,"ru":"Божественная аура","en":"Divine aura","ja":"神聖な光"}],"animation":[{"id":"auto","level":1,"ru":"По настроению","en":"Follow mood","ja":"気分に合わせる"},{"id":"calm","level":1,"ru":"Спокойствие","en":"Calm","ja":"おだやか"},{"id":"playful","level":2,"ru":"Радость","en":"Playful","ja":"元気"},{"id":"float","level":4,"ru":"Парение","en":"Floating","ja":"浮遊"}]}).map(([k,v])=>[k,Object.freeze(v.map(Object.freeze))])));
function wardrobeChoice(kind,value){return wardrobe[kind].some(x=>x.id===value)?value:wardrobe[kind][0].id;}
function available(kind,id,level){return !!wardrobe[kind]?.some(x=>x.id===id&&x.level<=level);}
function activeLook(pref,level){return Object.fromEntries(Object.keys(wardrobe).map(k=>[k,available(k,pref[k],level)?pref[k]:wardrobe[k][0].id]));}
function cleanName(value){return Array.from(String(typeof value==="string"?value:"").replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,"").trim()).slice(0,24).join("");}
function xpOf(p){const x=Number(p?.xp);return Number.isFinite(x)?Math.max(0,Math.floor(x)):0;}
function normalize(value){const v=value&&typeof value==="object"?value:{},stamp=Number(v.updatedAt);return {accessory:cosmetics.some(c=>c.id===v.accessory)?v.accessory:"plain",name:cleanName(v.name),palette:palettes.includes(v.palette)?v.palette:"sakura",habitat:habitats.includes(v.habitat)?v.habitat:"garden",...Object.fromEntries(Object.keys(wardrobe).map(k=>[k,wardrobeChoice(k,v[k])])),updatedAt:Number.isFinite(stamp)?Math.max(0,stamp):0};}
function merge(a,b){const l=normalize(a),r=normalize(b);return l.updatedAt>=r.updatedAt?l:r;}
function status(progress,day){
 const xp=xpOf(progress);let i=0;for(let j=1;j<stages.length;j++)if(xp>=stages[j].xp)i=j;
 const level=i+1,current=stages[i],next=stages[i+1]||null,unlocked=cosmetics.filter(c=>c.level<=level),pref=normalize(progress?.companion);
 const active=unlocked.some(c=>c.id===pref.accessory)?pref.accessory:"plain";
 const todayXp=progress?.dailyDate===day?Math.max(0,Number(progress.dailyXP)||0):0;
 const mood=todayXp>=20?"celebrate":todayXp>0?"encourage":"welcome";
 return {xp,level,current,next,unlocked,active,look:activeLook(pref,level),mood,percent:next?Math.min(100,Math.floor((xp-current.xp)/(next.xp-current.xp)*100)):100,remaining:next?next.xp-xp:0};
}
function select(progress,id,now=Date.now()){
 if(!progress||!status(progress,"").unlocked.some(c=>c.id===id))return false;
 if(normalize(progress.companion).accessory===id)return false;
 progress.companion={...normalize(progress.companion),accessory:id,updatedAt:Math.max(Number(now)||0,normalize(progress.companion).updatedAt+1)};return true;
}
function customize(progress,value,now=Date.now()){
 if(!progress||!value||typeof value!=="object")return false;
 const before=normalize(progress.companion),next=normalize({...before,...value}),s=status(progress,"");
 if(!s.unlocked.some(c=>c.id===next.accessory)||Object.keys(wardrobe).some(k=>!available(k,next[k],s.level)))return false;
 if(["accessory","name","palette","habitat",...Object.keys(wardrobe)].every(k=>before[k]===next[k]))return false;
 progress.companion={...next,updatedAt:Math.max(Number(now)||0,before.updatedAt+1)};
 return true;
}
window.n5QuestKitsune=Object.freeze({stages,cosmetics,palettes,habitats,wardrobe,available,activeLook,normalize,merge,status,select,customize});
})();
