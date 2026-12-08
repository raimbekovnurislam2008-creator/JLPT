/* Whole-character illustrations: outfit × accessory × resting place.
 Existing companion IDs and purchase rules are unchanged. */
(function(){"use strict";
const base="assets/kitsune/chibi-v3/",outfits=Object.freeze(["none","scarf","haori","festival","celestial","indigo"]),rows=Object.freeze(["plain","ribbon","bell","flower","halo"]),columns=Object.freeze(["none","tatami","zabuton","cloud","lotus"]);
let loaded=false,promise=null;
function select(p={}){
 const outfit=outfits.includes(p.outfit)?p.outfit:"none",row=Math.max(0,rows.indexOf(p.accessory)),col=Math.max(0,columns.indexOf(p.mat));
 return {outfit,row,col,key:outfit+"-"+rows[row]+"-"+columns[col],src:base+outfit+".webp",position:col*25+"% "+row*25+"%"};
}
function apply(sprite,p){
 const s=select(p);sprite.dataset.spriteKey=s.key;sprite.dataset.outfit=s.outfit;sprite.dataset.accessory=rows[s.row];sprite.dataset.mat=columns[s.col];sprite.dataset.palette=["sakura","gold","moon","snow"].includes(p.palette)?p.palette:"sakura";
 sprite.style.backgroundImage='url("'+s.src+'")';sprite.style.backgroundPosition=s.position;
 return s;
}
function preview(p){
 if(!loaded)return null;
 const sprite=document.createElement("span");sprite.className="kitsune-chibi-sprite kitsune-chibi-thumbnail";sprite.setAttribute("aria-hidden","true");apply(sprite,p);return sprite;
}
function paint(wrap,p){
 if(!loaded||!wrap)return false;
 let sprite=wrap.querySelector(":scope > .kitsune-chibi-sprite");
 if(!sprite){sprite=document.createElement("span");sprite.className="kitsune-chibi-sprite kitsune-chibi-character";sprite.setAttribute("aria-hidden","true");wrap.prepend(sprite);}
 apply(sprite,p);wrap.dataset.artV3="true";
 for(const layer of wrap.querySelectorAll(":scope > img[id], :scope > [data-kitsune-layer='outfit'], :scope > [data-kitsune-layer='accessory']")){layer.hidden=true;layer.removeAttribute("src");}
 return true;
}
const contexts=new WeakMap();
function place(wrap,p,move,label){
 if(!loaded||!wrap)return;
 const scene=wrap.closest("#kitsuneRoomScene");if(!scene)return;
 const clamp=(n,max)=>Math.max(-max,Math.min(max,Number.isFinite(Number(n))?Number(n):0));
 const clean=v=>({x:clamp(v?.x,.035),y:clamp(v?.y,.025)});
 const update=(v)=>{wrap.style.setProperty("--seat-x",v.x*100+"%");wrap.style.setProperty("--seat-y",v.y*100+"%");};
 let c=contexts.get(wrap);
 if(!c){c={drag:null,suppress:false};contexts.set(wrap,c);
  const applyMove=v=>{c.pos=clean(v);update(c.pos);c.move("mat",c.pos);};
  wrap.addEventListener("pointerdown",e=>{if(e.button>0)return;c.suppress=false;const r=scene.getBoundingClientRect();if(!r.width||!r.height)return;c.drag={id:e.pointerId,x:e.clientX,y:e.clientY,old:{...c.pos},width:r.width,height:r.height,moved:false};});
  wrap.addEventListener("pointermove",e=>{const d=c.drag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<6)return;if(!d.moved){d.moved=true;try{wrap.setPointerCapture(e.pointerId);}catch{}}e.preventDefault();applyMove({x:d.old.x+dx/d.width,y:d.old.y+dy/d.height});});
  const end=(e,cancel)=>{const d=c.drag;if(!d||d.id!==e.pointerId)return;if(cancel&&d.moved)applyMove(d.old);c.suppress=d.moved;c.drag=null;};
  wrap.addEventListener("pointerup",e=>end(e,false));wrap.addEventListener("pointercancel",e=>end(e,true));wrap.addEventListener("lostpointercapture",e=>end(e,false));
  wrap.addEventListener("click",e=>{if(c.suppress){c.suppress=false;e.stopImmediatePropagation();e.preventDefault();}},true);
  wrap.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;e.preventDefault();applyMove({x:c.pos.x+(e.key==="ArrowRight"?.01:e.key==="ArrowLeft"?-.01:0),y:c.pos.y+(e.key==="ArrowDown"?.01:e.key==="ArrowUp"?-.01:0)});});
 }
 c.pos=clean(p.roomPositions?.mat);c.move=move;update(c.pos);wrap.tabIndex=0;wrap.setAttribute("role","button");wrap.setAttribute("aria-label",label("mat",p.mat));
}
async function load(){
 if(loaded)return true;if(promise)return promise;
 promise=(async()=>{try{const r=await fetch(base+"manifest.json",{cache:"no-store"});if(!r.ok)return false;const m=await r.json();
 if(m.version!==3||m.cellSize!==256||JSON.stringify(m.rows)!==JSON.stringify(rows)||JSON.stringify(m.columns)!==JSON.stringify(columns)||!outfits.every(k=>m.files?.[k]===k+".webp"))return false;
 await Promise.all(outfits.map(k=>new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>img.naturalWidth===1280&&img.naturalHeight===1280?resolve():reject(Error("Invalid atlas size"));img.onerror=reject;img.src=base+k+".webp";})));
 loaded=true;return true;}catch{return false;}finally{promise=null;}})();return promise;
}
window.n5QuestKitsuneChibi=Object.freeze({outfits,rows,columns,select,apply,preview,paint,place,load,ready:()=>loaded});
})();
