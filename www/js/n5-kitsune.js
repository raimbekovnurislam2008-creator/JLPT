/* Kitsune companion: progression derived from existing earned XP.
 * Cosmetic selection is additive; no XP is consumed or awarded. */
(function(){"use strict";
const stages=Object.freeze([{"id":"bud","xp":0,"ru":"Первая встреча","en":"First meeting","ja":"出会い"},{"id":"friend","xp":150,"ru":"Друг","en":"Friend","ja":"友達"},{"id":"guide","xp":500,"ru":"Проводник","en":"Guide","ja":"案内役"},{"id":"guardian","xp":1200,"ru":"Хранитель","en":"Guardian","ja":"守り狐"},{"id":"spirit","xp":2500,"ru":"Дух сакуры","en":"Sakura spirit","ja":"桜の精"}].map(Object.freeze)),cosmetics=Object.freeze([{"id":"plain","level":1,"ru":"Без аксессуара","en":"No accessory","ja":"装飾なし"},{"id":"ribbon","level":2,"ru":"Лента сакуры","en":"Sakura ribbon","ja":"桜のリボン"},{"id":"bell","level":3,"ru":"Золотой колокольчик","en":"Golden bell","ja":"金の鈴"},{"id":"flower","level":4,"ru":"Венок сакуры","en":"Sakura crown","ja":"桜の冠"},{"id":"halo","level":5,"ru":"Сияние духа","en":"Spirit halo","ja":"狐の光"}].map(Object.freeze));
const palettes=Object.freeze(["sakura","gold","moon","snow"]),habitats=Object.freeze(["garden","torii","moon","fuji"]);
const wardrobe=Object.freeze(Object.fromEntries(Object.entries({"outfit":[{"id":"none","level":1,"ru":"Без одежды","en":"No outfit","ja":"衣装なし"},{"id":"scarf","level":2,"ru":"Шарф сакуры","en":"Sakura scarf","ja":"桜のマフラー"},{"id":"haori","level":3,"ru":"Хаори хранителя","en":"Guardian haori","ja":"守り狐の羽織"},{"id":"festival","level":4,"ru":"Праздничный наряд","en":"Festival outfit","ja":"祭りの衣装"},{"id":"celestial","level":5,"ru":"Небесная мантия","en":"Celestial mantle","ja":"天の羽衣"},{"id":"indigo","level":1,"shop":"indigo","ru":"Хаори индиго","en":"Indigo haori","ja":"藍色の羽織"}],"effect":[{"id":"none","level":1,"ru":"Без эффекта","en":"No effect","ja":"効果なし"},{"id":"petals","level":2,"ru":"Лепестки сакуры","en":"Sakura petals","ja":"桜吹雪"},{"id":"moonfire","level":3,"ru":"Лунные огоньки","en":"Moon flames","ja":"月の狐火"},{"id":"starlight","level":4,"ru":"Звёздная пыль","en":"Stardust","ja":"星のきらめき"},{"id":"aura","level":5,"ru":"Божественная аура","en":"Divine aura","ja":"神聖な光"},{"id":"fireflies","level":1,"shop":"fireflies","ru":"Светлячки","en":"Fireflies","ja":"蛍"}],"animation":[{"id":"auto","level":1,"ru":"По настроению","en":"Follow mood","ja":"気分に合わせる"},{"id":"calm","level":1,"ru":"Спокойствие","en":"Calm","ja":"おだやか"},{"id":"playful","level":2,"ru":"Радость","en":"Playful","ja":"元気"},{"id":"float","level":4,"ru":"Парение","en":"Floating","ja":"浮遊"}]}).map(([k,v])=>[k,Object.freeze(v.map(Object.freeze))])));
const furniture=Object.freeze(Object.fromEntries(Object.entries({"mat":[{"id":"none","level":1,"ru":"Без коврика","en":"No mat","ja":"敷物なし"},{"id":"tatami","level":1,"ru":"Татами","en":"Tatami","ja":"畳"},{"id":"zabuton","level":2,"ru":"Подушка дзабутон","en":"Zabuton cushion","ja":"座布団"},{"id":"cloud","level":4,"ru":"Облачное ложе","en":"Cloud bed","ja":"雲の寝床"},{"id":"lotus","level":1,"shop":"lotus","ru":"Лотосовое ложе","en":"Lotus bed","ja":"蓮の寝床"}],"plant":[{"id":"none","level":1,"ru":"Без растения","en":"No plant","ja":"植物なし"},{"id":"bamboo","level":1,"ru":"Бамбук","en":"Bamboo","ja":"竹"},{"id":"bonsai","level":3,"ru":"Бонсай","en":"Bonsai","ja":"盆栽"},{"id":"sakura","level":5,"ru":"Мини-сакура","en":"Mini sakura","ja":"小さな桜"},{"id":"maple","level":1,"shop":"maple","ru":"Осенний клён","en":"Autumn maple","ja":"紅葉"}],"lamp":[{"id":"none","level":1,"ru":"Без фонаря","en":"No lantern","ja":"灯りなし"},{"id":"chochin","level":2,"ru":"Бумажный фонарь","en":"Paper lantern","ja":"提灯"},{"id":"stone","level":3,"ru":"Каменный фонарь","en":"Stone lantern","ja":"石灯籠"},{"id":"moon","level":5,"ru":"Лунный светильник","en":"Moon lantern","ja":"月の灯り"},{"id":"star","level":1,"shop":"star","ru":"Звёздный фонарь","en":"Star lantern","ja":"星の灯り"}],"decor":[{"id":"none","level":1,"ru":"Без декора","en":"No decoration","ja":"飾りなし"},{"id":"tea","level":1,"ru":"Чайный столик","en":"Tea table","ja":"茶卓"},{"id":"books","level":2,"ru":"Стопка книг","en":"Books","ja":"本"},{"id":"shrine","level":4,"ru":"Маленькое святилище","en":"Mini shrine","ja":"小さな神社"},{"id":"daruma","level":1,"shop":"daruma","ru":"Дарума","en":"Daruma","ja":"だるま"}],"layout":[{"id":"normal","level":1,"ru":"Растение слева","en":"Plant on left","ja":"植物は左"},{"id":"mirror","level":1,"ru":"Растение справа","en":"Plant on right","ja":"植物は右"}]}).map(([k,v])=>[k,Object.freeze(v.map(Object.freeze))])));
const slots=Object.freeze({...wardrobe,...furniture});
function wardrobeChoice(kind,value){return slots[kind].some(x=>x.id===value)?value:slots[kind][0].id;}
function available(kind,id,level,progress){return !!slots[kind]?.some(x=>x.id===id&&(x.shop?window.n5QuestSakuraShop?.owns(progress,x.shop):x.level<=level));}
function activeLook(pref,level,progress){return Object.fromEntries(Object.keys(slots).map(k=>[k,available(k,pref[k],level,progress)?pref[k]:slots[k][0].id]));}
function cleanName(value){return Array.from(String(typeof value==="string"?value:"").replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,"").trim()).slice(0,24).join("");}
function xpOf(p){const x=Number(p?.xp);return Number.isFinite(x)?Math.max(0,Math.floor(x)):0;}
const roomLimits={mat:[.035,.025],plant:[.055,.045],lamp:[.045,.05],decor:[.055,.045]};
function roomPositions(v){const clamp=(n,m)=>Math.max(-m,Math.min(m,Number.isFinite(Number(n))?Number(n):0));return Object.fromEntries(Object.entries(roomLimits).map(([k,[x,y]])=>[k,{x:clamp(v?.[k]?.x,x),y:clamp(v?.[k]?.y,y)}]));}
function normalize(value){const v=value&&typeof value==="object"?value:{},stamp=Number(v.updatedAt);return {accessory:cosmetics.some(c=>c.id===v.accessory)?v.accessory:"plain",name:cleanName(v.name),palette:palettes.includes(v.palette)?v.palette:"sakura",habitat:habitats.includes(v.habitat)?v.habitat:"garden",...Object.fromEntries(Object.keys(slots).map(k=>[k,wardrobeChoice(k,v[k])])),roomPositions:roomPositions(v.roomPositions),updatedAt:Number.isFinite(stamp)?Math.max(0,stamp):0};}
function merge(a,b){const l=normalize(a),r=normalize(b);return l.updatedAt>=r.updatedAt?l:r;}
function status(progress,day){
 const xp=xpOf(progress);let i=0;for(let j=1;j<stages.length;j++)if(xp>=stages[j].xp)i=j;
 const level=i+1,current=stages[i],next=stages[i+1]||null,unlocked=cosmetics.filter(c=>c.level<=level),pref=normalize(progress?.companion);
 const active=unlocked.some(c=>c.id===pref.accessory)?pref.accessory:"plain";
 const todayXp=progress?.dailyDate===day?Math.max(0,Number(progress.dailyXP)||0):0;
 const mood=todayXp>=20?"celebrate":todayXp>0?"encourage":"welcome";
 return {xp,level,current,next,unlocked,active,look:activeLook(pref,level,progress),mood,percent:next?Math.min(100,Math.floor((xp-current.xp)/(next.xp-current.xp)*100)):100,remaining:next?next.xp-xp:0};
}
function select(progress,id,now=Date.now()){
 if(!progress||!status(progress,"").unlocked.some(c=>c.id===id))return false;
 if(normalize(progress.companion).accessory===id)return false;
 progress.companion={...normalize(progress.companion),accessory:id,updatedAt:Math.max(Number(now)||0,normalize(progress.companion).updatedAt+1)};return true;
}
function customize(progress,value,now=Date.now()){
 if(!progress||!value||typeof value!=="object")return false;
 const before=normalize(progress.companion),s=status(progress,""),next=normalize({...before,accessory:s.active,...s.look,...value});
 if(!s.unlocked.some(c=>c.id===next.accessory)||Object.keys(slots).some(k=>!available(k,next[k],s.level,progress)))return false;
 if(["accessory","name","palette","habitat",...Object.keys(slots)].every(k=>before[k]===next[k])&&JSON.stringify(before.roomPositions)===JSON.stringify(next.roomPositions))return false;
 progress.companion={...next,updatedAt:Math.max(Number(now)||0,before.updatedAt+1)};
 return true;
}
window.n5QuestKitsune=Object.freeze({stages,cosmetics,palettes,habitats,wardrobe,furniture,available,activeLook,roomPositions,normalize,merge,status,select,customize});
})();
