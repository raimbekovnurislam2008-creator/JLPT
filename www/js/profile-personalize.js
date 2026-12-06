/* N5 Quest profile personalization. */
(function personalization(){
"use strict";
const $=sel=>document.querySelector(sel);
const lang=()=>$("#language")?.value||"ru";
const localized={
 ru:{edit:"✏️ Редактировать профиль",title:"Редактирование профиля",name:"Имя",nickname:"Никнейм",avatar:"Аватар",cover:"Фон профиля",photo:"Загрузить фото",background:"Загрузить фон",save:"Сохранить",cancel:"Отмена",theme:"Тема приложения",light:"☀️ Светлая",dark:"🌙 Тёмная",welcome:"С возвращением",fallback:"Мой профиль",bad:"Введи имя и никнейм до 30 символов",image:"Выбери JPEG, PNG или WebP до 5 МБ",error:"Не получилось обработать фотографию",note:"Фото и настройки сохраняются в профиле и синхронизируются после входа."},
 en:{edit:"✏️ Edit profile",title:"Edit profile",name:"Name",nickname:"Nickname",avatar:"Avatar",cover:"Profile background",photo:"Upload photo",background:"Upload background",save:"Save",cancel:"Cancel",theme:"App theme",light:"☀️ Light",dark:"🌙 Dark",welcome:"Welcome back",fallback:"My profile",bad:"Enter a name and nickname up to 30 characters",image:"Use JPEG, PNG or WebP under 5 MB",error:"Could not process image",note:"Photos and settings are saved in your profile and synced after sign-in."},
 ja:{edit:"✏️ プロフィール編集",title:"プロフィール編集",name:"名前",nickname:"ニックネーム",avatar:"アバター",cover:"プロフィール背景",photo:"写真を選ぶ",background:"背景を選ぶ",save:"保存",cancel:"キャンセル",theme:"テーマ",light:"☀️ ライト",dark:"🌙 ダーク",welcome:"おかえり",fallback:"マイプロフィール",bad:"名前とニックネームは30文字以内です",image:"5MB以内のJPEG、PNG、WebPを選んでください",error:"画像を処理できませんでした",note:"写真と設定はログイン後に同期されます。"}
};
const t=()=>localized[lang()]||localized.ru;
const coverLocale={
 ru:{preview:"Подгони фон профиля",help:"Передвигай фотографию пальцем или мышью. Масштаб и положение можно точно настроить ползунками.",fit:"Отображение",fill:"Заполнить",contain:"Вместить полностью",zoom:"Масштаб",horizontal:"По горизонтали",vertical:"По вертикали",reset:"Сбросить положение"},
 en:{preview:"Adjust profile cover",help:"Drag the image to position it. Use the controls to fine-tune zoom and alignment.",fit:"Display",fill:"Fill",contain:"Fit whole photo",zoom:"Zoom",horizontal:"Horizontal",vertical:"Vertical",reset:"Reset positioning"},
 ja:{preview:"プロフィール背景を調整",help:"指やマウスで写真を動かせます。スライダーで拡大率と位置を調整できます。",fit:"表示方法",fill:"全体を覆う",contain:"写真全体を表示",zoom:"拡大率",horizontal:"横方向",vertical:"縦方向",reset:"配置をリセット"}
};
const coverT=()=>coverLocale[lang()]||coverLocale.ru;
const clamp=(value,min,max,fallback)=>{
 const number=Number(value);
 return Number.isFinite(number)?Math.max(min,Math.min(max,number)):fallback;
};
const avatars=[["mentor","assets/anime/mentor-portrait.webp","Sakura"],["fuji","assets/anime/chapter-fuji.webp","Fuji"],["torii","assets/anime/chapter-torii.webp","Torii"],["emblem","assets/anime/sakura-emblem.png","Sakura"],["custom","","Photo"]];
const covers=[["sakura","assets/anime/journey-fuji-sakura.webp","Sakura"],["fuji","assets/anime/chapter-fuji.webp","Fuji"],["torii","assets/anime/chapter-torii.webp","Torii"],["village","assets/anime/chapter-village.webp","Village"],["custom","","Photo"]];
function imageSafe(value){return typeof value==="string"&&value.length<=170000&&/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value)?value:"";}
function normalize(raw){
 const p=raw&&typeof raw==="object"?raw:{};
 const out={name:"",nickname:"",avatar:"mentor",cover:"sakura",avatarImage:"",coverImage:"",coverFit:"cover",coverX:50,coverY:50,coverZoom:100,theme:"light",updatedAt:0};
 for(const key of ["name","nickname"])if(typeof p[key]==="string")out[key]=p[key].replace(/[\u0000-\u001f\u007f<>]/g,"").trim().slice(0,30);
 out.avatar=avatars.some(x=>x[0]===p.avatar)?p.avatar:"mentor";
 out.cover=covers.some(x=>x[0]===p.cover)?p.cover:"sakura";
 out.avatarImage=imageSafe(p.avatarImage);
 out.coverImage=imageSafe(p.coverImage);
 if(out.avatar==="custom"&&!out.avatarImage)out.avatar="mentor";
 if(out.cover==="custom"&&!out.coverImage)out.cover="sakura";
 out.coverFit=p.coverFit==="contain"?"contain":"cover";
 out.coverX=clamp(p.coverX,0,100,50);
 out.coverY=clamp(p.coverY,0,100,50);
 out.coverZoom=clamp(p.coverZoom,100,250,100);
 out.theme=p.theme==="dark"?"dark":"light";
 out.updatedAt=Number.isFinite(Number(p.updatedAt))?Math.max(0,Number(p.updatedAt)):0;
 return out;
}
const current=()=>normalize(typeof state!=="undefined"?state.personalization:null);
const picture=(type,p)=>p[type]==="custom"?imageSafe(p[type+"Image"]):
 (type==="avatar"?avatars:covers).find(x=>x[0]===p[type])?.[1]||"";
function paintCover(image,p){
 if(!image)return;
 const source=picture("cover",p);
 // Avoid decoding the same large user photo on every drag/slider update.
 if(image.dataset.n5CoverSource!==source){
  image.src=source;
  image.dataset.n5CoverSource=source;
 }
 image.style.objectFit=p.coverFit;
 image.style.objectPosition=p.coverX+"% "+p.coverY+"%";
 image.style.transform="scale("+(p.coverZoom/100)+")";
}
function updateUI(){
 const p=current(),words=t(),nickname=p.nickname||p.name;
 document.documentElement.dataset.theme=p.theme;
 document.documentElement.style.colorScheme=p.theme;
 const hero=$("#page-profile .profile-hero"),mini=$(".quest-account-cover");
 for(const node of [hero,mini])if(node)node.style.setProperty("--profile-cover",'url("'+picture("cover",p)+'")');
 for(const image of document.querySelectorAll(".profile-cover-photo"))paintCover(image,p);
 for(const img of document.querySelectorAll(".profile-avatar,.quest-account-main img")){img.src=picture("avatar",p);img.alt=nickname||words.fallback;}
 const title=$("#profileHeading");if(title)title.textContent=p.name||words.fallback;
 const subtitle=$("#page-profile .profile-hero-copy > p");
 if(subtitle)subtitle.textContent=nickname?"@"+nickname:"";
 const account=$(".quest-account-main strong");if(account)account.textContent=nickname||p.name||words.fallback;
 const greeting=$(".quest-mobile-greeting .quest-small-label");
 if(greeting)greeting.textContent=nickname?"🌸 "+words.welcome+", "+nickname+"!":words.welcome+"!";
 const h=$("#homePersonalGreeting");if(h)h.textContent=nickname?words.welcome+", "+nickname+"!":words.welcome+"!";
 const editButton=$("#profileEditButton");if(editButton){editButton.setAttribute("aria-label",words.edit);editButton.setAttribute("title",words.edit);}
 for(const button of document.querySelectorAll("[data-profile-theme]")){
  button.textContent=button.dataset.profileTheme==="dark"?words.dark:words.light;
  button.setAttribute("aria-pressed",String(p.theme===button.dataset.profileTheme));
 }
 const themeTitle=$("#profileThemeTitle");if(themeTitle)themeTitle.textContent=words.theme;
 const dialog=$("#profilePersonalizationDialog");if(dialog?.open)translateDialog();
}
function changeTheme(value){
 if(!["light","dark"].includes(value))return;
 const p=current();if(p.theme===value)return;
 p.theme=value;p.updatedAt=Date.now();state.personalization=p;
 window.save();updateUI();
}
let draft=null;
function makeDialog(){
 let d=$("#profilePersonalizationDialog");if(d)return d;
 d=document.createElement("dialog");
 d.id="profilePersonalizationDialog";
 d.className="profile-personalize-dialog";
 d.setAttribute("aria-labelledby","personalizeTitle");
 d.innerHTML='<div class="personalize-head"><h2 id="personalizeTitle"></h2><button type="button" data-close aria-label="Close">×</button></div><form id="personalizeForm"><label class="personalize-label"><span id="personalizeNameText"></span><input id="personalizeName" name="name" maxlength="30" required autocomplete="name"></label><label class="personalize-label"><span id="personalizeNickText"></span><input id="personalizeNick" name="nickname" maxlength="30" required></label><h3 id="personalizeAvatarTitle"></h3><div id="personalizeAvatars" class="personalize-choices"></div><label class="personalize-upload"><span id="personalizeAvatarUploadTitle"></span><input id="personalizeAvatarFile" type="file" accept="image/jpeg,image/png,image/webp"></label><h3 id="personalizeCoverTitle"></h3><div id="personalizeCovers" class="personalize-choices personalize-covers"></div><label class="personalize-upload"><span id="personalizeCoverUploadTitle"></span><input id="personalizeCoverFile" type="file" accept="image/jpeg,image/png,image/webp"></label><section class="personalize-cover-editor" aria-labelledby="personalizeCoverPreviewTitle"><h3 id="personalizeCoverPreviewTitle"></h3><div id="personalizeCoverPreview" class="personalize-cover-preview" tabindex="0" role="img"><img id="personalizeCoverPreviewImage" src="assets/anime/journey-fuji-sakura.webp" alt=""></div><p id="personalizeCoverHint" class="personalize-cover-hint"></p><div class="personalize-cover-controls"><label><span id="personalizeCoverFitLabel"></span><select id="personalizeCoverFit"><option value="cover"></option><option value="contain"></option></select></label><label><span id="personalizeCoverZoomLabel"></span><input id="personalizeCoverZoom" type="range" min="100" max="250" step="5" value="100"></label><label><span id="personalizeCoverXLabel"></span><input id="personalizeCoverX" type="range" min="0" max="100" step="1" value="50"></label><label><span id="personalizeCoverYLabel"></span><input id="personalizeCoverY" type="range" min="0" max="100" step="1" value="50"></label></div><button type="button" class="secondary personalize-cover-reset" id="personalizeCoverReset"></button></section><p id="personalizeNote" class="personalize-note"></p><p id="personalizeError" role="status" aria-live="polite"></p><div class="personalize-actions"><button type="button" class="personalize-cancel" data-close></button><button type="submit" class="primary personalize-submit"></button></div></form>';
 d.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>d.close()));
 d.addEventListener("click",event=>{if(event.target===d)d.close()});
 d.querySelector("#personalizeForm").addEventListener("submit",event=>{
  event.preventDefault();
  const name=d.querySelector("#personalizeName").value.trim(),nickname=d.querySelector("#personalizeNick").value.trim();
  if(!name||!nickname||name.length>30||nickname.length>30){
   d.querySelector("#personalizeError").textContent=t().bad;return;
  }
  state.personalization=normalize({...draft,name,nickname,updatedAt:Date.now()});
  window.save();d.close();updateUI();
 });
 for(const [type,selector] of [["avatar","#personalizeAvatarFile"],["cover","#personalizeCoverFile"]]){
  d.querySelector(selector).addEventListener("change",async event=>{
   const file=event.target.files?.[0];if(!file)return;
   try{
    draft[type+"Image"]=type==="cover"
      ?await shrinkCover(file,115000)
      :await shrink(file,180,180,65000);
    draft[type]="custom";
    d.querySelector("#personalizeError").textContent="";
    renderChoices();
   }catch(error){
    d.querySelector("#personalizeError").textContent=error?.code==="INVALID_IMAGE"?t().image:t().error;
   }finally{event.target.value="";}
  });
 }
 wireCoverEditor(d);
 document.body.appendChild(d);return d;
}
function renderCoverPreview(){
 const d=$("#profilePersonalizationDialog");if(!d||!draft)return;
 const image=d.querySelector("#personalizeCoverPreviewImage");
 paintCover(image,draft);
 for(const [id,key] of [["#personalizeCoverZoom","coverZoom"],["#personalizeCoverX","coverX"],["#personalizeCoverY","coverY"]]){
  const control=d.querySelector(id);if(control)control.value=String(draft[key]);
 }
 const fit=d.querySelector("#personalizeCoverFit");if(fit)fit.value=draft.coverFit;
}
function wireCoverEditor(d){
 for(const [id,key] of [["#personalizeCoverZoom","coverZoom"],["#personalizeCoverX","coverX"],["#personalizeCoverY","coverY"]]){
  d.querySelector(id).addEventListener("input",event=>{
   draft[key]=Number(event.target.value);
   renderCoverPreview();
  });
 }
 d.querySelector("#personalizeCoverFit").addEventListener("change",event=>{
  draft.coverFit=event.target.value==="contain"?"contain":"cover";
  renderCoverPreview();
 });
 d.querySelector("#personalizeCoverReset").addEventListener("click",()=>{
  Object.assign(draft,{coverFit:"cover",coverX:50,coverY:50,coverZoom:100});
  renderCoverPreview();
 });
 const preview=d.querySelector("#personalizeCoverPreview");
 let drag=null;
 preview.addEventListener("pointerdown",event=>{
  if(event.button!==undefined&&event.button!==0)return;
  const rect=preview.getBoundingClientRect();
  drag={id:event.pointerId,startX:event.clientX,startY:event.clientY,
   x:draft.coverX,y:draft.coverY,w:Math.max(rect.width,1),h:Math.max(rect.height,1)};
  preview.setPointerCapture?.(event.pointerId);
  event.preventDefault();
 });
 preview.addEventListener("pointermove",event=>{
  if(!drag||drag.id!==event.pointerId)return;
  draft.coverX=clamp(drag.x-(event.clientX-drag.startX)/drag.w*100,0,100,50);
  draft.coverY=clamp(drag.y-(event.clientY-drag.startY)/drag.h*100,0,100,50);
  renderCoverPreview();
 });
 const end=event=>{
  if(drag&&drag.id===event.pointerId){drag=null;
   if(preview.hasPointerCapture?.(event.pointerId))preview.releasePointerCapture(event.pointerId);
  }
 };
 preview.addEventListener("pointerup",end);
 preview.addEventListener("pointercancel",end);
 preview.addEventListener("lostpointercapture",()=>{drag=null;});
 preview.addEventListener("keydown",event=>{
  const changes={ArrowLeft:["coverX",-5],ArrowRight:["coverX",5],ArrowUp:["coverY",-5],ArrowDown:["coverY",5]};
  const item=changes[event.key];if(!item)return;
  event.preventDefault();
  draft[item[0]]=clamp(draft[item[0]]+item[1],0,100,50);
  renderCoverPreview();
 });
}
function translateDialog(){
 const d=$("#profilePersonalizationDialog");if(!d)return;
 const text=t(),labels={
  "#personalizeTitle":text.title,"#personalizeNameText":text.name,"#personalizeNickText":text.nickname,
  "#personalizeAvatarTitle":text.avatar,"#personalizeCoverTitle":text.cover,
  "#personalizeAvatarUploadTitle":text.photo,"#personalizeCoverUploadTitle":text.background,
  "#personalizeNote":text.note,".personalize-submit":text.save,".personalize-cancel":text.cancel,
  "#personalizeCoverPreviewTitle":coverT().preview,"#personalizeCoverHint":coverT().help,
  "#personalizeCoverFitLabel":coverT().fit,"#personalizeCoverZoomLabel":coverT().zoom,
  "#personalizeCoverXLabel":coverT().horizontal,"#personalizeCoverYLabel":coverT().vertical,
  "#personalizeCoverReset":coverT().reset
 };
 for(const [selector,value] of Object.entries(labels)){const node=d.querySelector(selector);if(node)node.textContent=value;}
 d.querySelector('#personalizeCoverFit option[value="cover"]').textContent=coverT().fill;
 d.querySelector('#personalizeCoverFit option[value="contain"]').textContent=coverT().contain;
 d.querySelector("#personalizeCoverPreview").setAttribute("aria-label",coverT().help);
 renderChoices();
}
function renderChoices(){
 const d=$("#profilePersonalizationDialog");if(!d||!draft)return;
 for(const [type,values,selector] of [["avatar",avatars,"#personalizeAvatars"],["cover",covers,"#personalizeCovers"]]){
  const root=d.querySelector(selector);root.replaceChildren();
  for(const [id,src,label] of values){
   if(id==="custom"&&!draft[type+"Image"])continue;
   const button=document.createElement("button");button.type="button";
   button.className="personalize-choice";button.dataset.type=type;button.dataset.choice=id;
   button.setAttribute("aria-pressed",String(draft[type]===id));
   const image=document.createElement("img");image.alt=label;image.src=id==="custom"?draft[type+"Image"]:src;button.appendChild(image);
   const text=document.createElement("small");text.textContent=id==="custom"?t().photo:label;button.appendChild(text);
   button.addEventListener("click",()=>{draft[type]=id;renderChoices()});root.appendChild(button);
  }
 }
 renderCoverPreview();
}
function edit(){
 const d=makeDialog();draft=current();
 d.querySelector("#personalizeName").value=draft.name;d.querySelector("#personalizeNick").value=draft.nickname;
 d.querySelector("#personalizeError").textContent="";
 translateDialog();
 if(!d.open)d.showModal();
}
async function shrinkCover(file,limit){
 if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){
  const error=new Error("Invalid file");error.code="INVALID_IMAGE";throw error;
 }
 const url=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=url;await image.decode();
  if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>45000000)throw Error("Bad image dimensions");
  // Preserve the original aspect ratio and the whole image. Never crop
  // portrait/square photos during upload: users choose the framing later.
  for(const maxDimension of [1280,1024,800,640,480,320]){
   const ratio=Math.min(1,maxDimension/Math.max(image.naturalWidth,image.naturalHeight));
   const canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));
   canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));
   const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas failed");
   ctx.fillStyle="#20222A";ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(image,0,0,canvas.width,canvas.height);
   for(const quality of [.84,.72,.6,.48,.36]){
    const result=canvas.toDataURL("image/jpeg",quality);
    if(result.length<=limit&&imageSafe(result))return result;
   }
  }
  throw Error("Image too big");
 }finally{URL.revokeObjectURL(url);}
}
async function shrink(file,width,height,limit){
 if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024){
  const error=new Error("Invalid file");error.code="INVALID_IMAGE";throw error;
 }
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>45000000)throw Error("Bad dimensions");
  const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas failed");
  const scale=Math.max(width/img.naturalWidth,height/img.naturalHeight);
  const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
  ctx.fillStyle="#FFF3E9";ctx.fillRect(0,0,width,height);
  ctx.drawImage(img,(width-w)/2,(height-h)/2,w,h);
  for(const q of [.78,.60,.44,.3]){
   const result=canvas.toDataURL("image/jpeg",q);
   if(result.length<=limit&&imageSafe(result))return result;
  }
  throw Error("Image too big");
 }finally{URL.revokeObjectURL(url);}
}
function mount(){
 // Static pencil button lives in profile hero so it is always visible.
 // The HTML invokes window.n5QuestPersonalization.edit() on click.
 const settings=$("#profileLanguageTitle")?.closest(".profile-settings-card");
 if(settings&&!$("#profileThemeRow")){
  const row=document.createElement("div");row.id="profileThemeRow";row.className="profile-theme-row";
  row.innerHTML='<strong id="profileThemeTitle"></strong><div class="profile-theme-buttons"><button type="button" data-profile-theme="light"></button><button type="button" data-profile-theme="dark"></button></div>';
  settings.appendChild(row);
  row.querySelectorAll("[data-profile-theme]").forEach(button=>button.addEventListener("click",()=>changeTheme(button.dataset.profileTheme)));
 }
 updateUI();
}
window.n5QuestPersonalization={current,normalize,edit,changeTheme,render:updateUI,mount,shrink,shrinkCover};
mount();
$("#language")?.addEventListener("change",updateUI);
window.addEventListener("pageshow",updateUI);
})();
