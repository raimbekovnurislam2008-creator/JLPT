/* Illustrated Kitsune World. Optional until the complete raster asset pack is present.
 * Uses a fixed allowlist, local resources only, and never changes ownership or XP. */
(function(){"use strict";
const base="assets/kitsune/art-v2/",names=Object.freeze(["habitat-garden","habitat-torii","habitat-moon","habitat-fuji","fox","fox-ceremonial","accessory-ribbon","accessory-bell","accessory-flower","outfit-festival","outfit-haori","outfit-celestial","effect-aura","effect-petals","room-mat-tatami","room-mat-zabuton","room-mat-cloud","room-plant-bamboo","room-plant-bonsai","room-plant-sakura","room-lamp-chochin","room-lamp-stone","room-lamp-moon","room-decor-tea","room-decor-books","room-decor-shrine","effect-moonfire","effect-starlight","outfit-indigo"]);
const keys=new Set(names),slots=["mat","plant","lamp","decor"];
let enabled=false,loading=null;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number.isFinite(Number(v))?Number(v):0));
const limits={mat:[.035,.025],plant:[.055,.045],lamp:[.045,.05],decor:[.055,.045]};
function offset(kind,v){const [x,y]=limits[kind]||[0,0];return{x:clamp(v?.x,-x,x),y:clamp(v?.y,-y,y)};}
function positions(v){return Object.fromEntries(slots.map(k=>[k,offset(k,v?.[k])]));}
function anchor(kind,layout,item,v){const mirror=layout==="mirror";const p=offset(kind,v);const a=kind==="mat"?[.5,.87]:kind==="plant"?[.17,.81]:kind==="decor"?[.83,.85]:[.84,item==="chochin"?.43:.78];return {x:(mirror?1-a[0]:a[0])+p.x,y:a[1]+p.y};}
function source(key,fallback=""){return enabled&&keys.has(key)?base+key+".webp":fallback;}
function thumbnail(kind,id,fallback=""){if(kind==="habitat")return source("habitat-"+id,fallback);if(kind==="accessory")return source(id==="plain"?"fox":id==="halo"?"effect-aura":"accessory-"+id,fallback);return source(kind+"-"+id,fallback);}
function setImage(img,url){if(!img)return;img.hidden=!url;if(!url){img.removeAttribute("src");delete img.dataset.raster;return;}if(img.getAttribute("src")!==url)img.src=url;img.dataset.raster=String(url.startsWith(base));}
function paintAvatar(wrap,p){
 if(!enabled||!wrap)return false;
 const img=wrap.querySelector(":scope > img[id]");if(!img)return false;
 wrap.dataset.artV2="true";wrap.dataset.accessory=p.accessory;wrap.dataset.outfit=p.outfit;wrap.dataset.effect=p.effect;
 const chibi=window.n5QuestKitsuneChibi;
 if(chibi?.paint(wrap,p)){
  const layer=wrap.querySelector('[data-kitsune-layer="effect"]'),item=p.effect;
  setImage(layer,item&&item!=="none"?source("effect-"+item,"assets/kitsune/effect-"+item+".svg"):"");
  return true;
 }

 setImage(img,source("fox"));img.dataset.palette=p.palette;
 let accessory=wrap.querySelector('[data-kitsune-layer="accessory"]');
 if(!accessory){accessory=document.createElement("img");accessory.className="kitsune-avatar-layer kitsune-raster-accessory";accessory.dataset.kitsuneLayer="accessory";accessory.alt="";wrap.append(accessory);}
 setImage(accessory,p.accessory==="plain"?"":source(p.accessory==="halo"?"effect-aura":"accessory-"+p.accessory));
 for(const kind of ["outfit","effect"]){const layer=wrap.querySelector('[data-kitsune-layer="'+kind+'"]'),item=p[kind];setImage(layer,item&&item!=="none"?source(kind+"-"+item,"assets/kitsune/"+kind+"-"+item+".svg"):"");}
 return true;
}
const handlers=new WeakMap();
function bindDrag(img,kind){
 if(handlers.has(img))return handlers.get(img);
 const h={context:null,drag:null};
 const apply=(p)=>{const c=h.context;if(!c)return;const next=offset(kind,p);c.move(kind,next);const a=anchor(kind,c.layout,c.item,next);img.style.left=a.x*100+"%";img.style.top=a.y*100+"%";};
 img.addEventListener("pointerdown",e=>{if(!h.context||img.hidden||e.button>0)return;const r=img.closest("#kitsuneRoomScene").getBoundingClientRect();if(!r.width||!r.height)return;e.preventDefault();e.stopPropagation();h.drag={id:e.pointerId,x:e.clientX,y:e.clientY,r,old:offset(kind,h.context.position)};try{img.setPointerCapture(e.pointerId);}catch{}img.dataset.dragging="true";});
 img.addEventListener("pointermove",e=>{const d=h.drag;if(!d||d.id!==e.pointerId)return;e.preventDefault();apply({x:d.old.x+(e.clientX-d.x)/d.r.width,y:d.old.y+(e.clientY-d.y)/d.r.height});});
 const end=(e,cancel=false)=>{const d=h.drag;if(!d||d.id!==e.pointerId)return;if(cancel)apply(d.old);h.drag=null;delete img.dataset.dragging;};
 img.addEventListener("pointerup",e=>end(e));img.addEventListener("pointercancel",e=>end(e,true));img.addEventListener("lostpointercapture",e=>end(e));
 img.addEventListener("keydown",e=>{if(!h.context||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();const p=offset(kind,h.context.position);apply({x:p.x+(e.key==="ArrowRight"?.01:e.key==="ArrowLeft"?-.01:0),y:p.y+(e.key==="ArrowDown"?.01:e.key==="ArrowUp"?-.01:0)});});
 handlers.set(img,h);return h;
}
function paintScene(scene,p,move,label){
 if(!enabled||!scene)return false;
 scene.dataset.artV2="true";scene.dataset.habitat=p.habitat;scene.dataset.layout=p.layout;scene.dataset.lamp=p.lamp;scene.dataset.mat=p.mat;
 scene.style.backgroundImage='url("'+source("habitat-"+p.habitat)+'")';
 const chibi=window.n5QuestKitsuneChibi,whole=Boolean(chibi?.ready());
 scene.toggleAttribute("data-chibi-scene",whole);
 if(whole){const mat=scene.querySelector("#kitsune-room-mat");setImage(mat,"");if(mat){mat.tabIndex=-1;mat.removeAttribute("role");}chibi.place(scene.querySelector('[data-avatar="kitsuneRoomArt"]'),p,move,label);}

 for(const kind of slots){if(whole&&kind==="mat")continue;const img=scene.querySelector("#kitsune-room-"+kind);if(!img)continue;const item=p[kind],url=item&&item!=="none"?source("room-"+kind+"-"+item,"assets/kitsune/room-"+kind+"-"+item+".svg"):"";setImage(img,url);
 if(!url){img.tabIndex=-1;continue;}const pos=offset(kind,p.roomPositions?.[kind]);const a=anchor(kind,p.layout,item,pos);img.style.left=a.x*100+"%";img.style.top=a.y*100+"%";img.tabIndex=0;img.setAttribute("role","button");img.setAttribute("aria-label",label(kind,item));img.draggable=false;
 const h=bindDrag(img,kind);h.context={layout:p.layout,item,position:pos,move:(k,next)=>{h.context.position=next;move(k,next);}};
 }
 return true;
}
const moving=new WeakMap();
function bounce(wrap){
 if(!enabled||!wrap||matchMedia("(prefers-reduced-motion: reduce)").matches||moving.has(wrap))return;
 let y=0,v=-130,last=performance.now(),elapsed=0;moving.set(wrap,true);wrap.dataset.bouncing="true";
 function tick(now){const dt=Math.min(.025,Math.max(.001,(now-last)/1000));last=now;elapsed+=dt;v+=(-115*y-15*v)*dt;y+=v*dt;y=Math.max(-26,Math.min(0,y));if(y===0&&v>0)v=-v*.28;wrap.style.setProperty("--kitsune-lift",y.toFixed(2)+"px");if(elapsed>1.1||elapsed>.28&&Math.abs(y)<.15&&Math.abs(v)<1){wrap.style.removeProperty("--kitsune-lift");delete wrap.dataset.bouncing;moving.delete(wrap);return;}requestAnimationFrame(tick);}
 requestAnimationFrame(tick);
}
function bindCompanion(wrap){if(!wrap||wrap.dataset.tapBound)return;wrap.dataset.tapBound="true";wrap.addEventListener("click",()=>bounce(wrap));}
async function enable(){
 if(enabled)return true;if(loading)return loading;
 loading=(async()=>{try{
 const response=await fetch(base+"manifest.json",{cache:"no-store"});if(!response.ok)return false;const manifest=await response.json();
 if(manifest.version!==2||!names.every(k=>manifest.files?.[k]===k+".webp"))return false;
 await Promise.all(names.map(k=>new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=reject;img.src=base+k+".webp";})));
 await window.n5QuestKitsuneChibi?.load();
 enabled=true;document.documentElement.dataset.kitsuneArt="v2";if(window.n5QuestKitsuneChibi?.ready())document.documentElement.dataset.kitsuneChibi="v3";window.n5QuestKitsuneUI?.render(true);window.n5QuestSakuraShopUI?.render();return true;
 }catch{return false;}finally{loading=null;}})();return loading;
}
window.n5QuestKitsuneArt=Object.freeze({names,positions,offset,anchor,source,thumbnail,paintAvatar,paintScene,bindCompanion,enable,ready:()=>enabled});
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>void enable(),{once:true});else void enable();}
})();
