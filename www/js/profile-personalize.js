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
const avatars=[["mentor","assets/anime/mentor-portrait.webp","Sakura"],["fuji","assets/anime/chapter-fuji.webp","Fuji"],["torii","assets/anime/chapter-torii.webp","Torii"],["emblem","assets/anime/sakura-emblem.png","Sakura"],["custom","","Photo"]];
const covers=[["sakura","assets/anime/journey-fuji-sakura.webp","Sakura"],["fuji","assets/anime/chapter-fuji.webp","Fuji"],["torii","assets/anime/chapter-torii.webp","Torii"],["village","assets/anime/chapter-village.webp","Village"],["custom","","Photo"]];
function imageSafe(value){return typeof value==="string"&&value.length<=170000&&/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(value)?value:"";}
function normalize(raw){
 const p=raw&&typeof raw==="object"?raw:{};
 const out={name:"",nickname:"",avatar:"mentor",cover:"sakura",avatarImage:"",coverImage:"",theme:"light",updatedAt:0};
 for(const key of ["name","nickname"])if(typeof p[key]==="string")out[key]=p[key].replace(/[\u0000-\u001f\u007f<>]/g,"").trim().slice(0,30);
 out.avatar=avatars.some(x=>x[0]===p.avatar)?p.avatar:"mentor";
 out.cover=covers.some(x=>x[0]===p.cover)?p.cover:"sakura";
 out.avatarImage=imageSafe(p.avatarImage);
 out.coverImage=imageSafe(p.coverImage);
 if(out.avatar==="custom"&&!out.avatarImage)out.avatar="mentor";
 if(out.cover==="custom"&&!out.coverImage)out.cover="sakura";
 out.theme=p.theme==="dark"?"dark":"light";
 out.updatedAt=Number.isFinite(Number(p.updatedAt))?Math.max(0,Number(p.updatedAt)):0;
 return out;
}
const current=()=>normalize(typeof state!=="undefined"?state.personalization:null);
const picture=(type,p)=>p[type]==="custom"?imageSafe(p[type+"Image"]):
 (type==="avatar"?avatars:covers).find(x=>x[0]===p[type])?.[1]||"";
function updateUI(){
 const p=current(),words=t(),nickname=p.nickname||p.name;
 document.documentElement.dataset.theme=p.theme;
 document.documentElement.style.colorScheme=p.theme;
 const hero=$("#page-profile .profile-hero"),mini=$(".quest-account-cover");
 for(const node of [hero,mini])if(node)node.style.setProperty("--profile-cover",'url("'+picture("cover",p)+'")');
 for(const img of document.querySelectorAll(".profile-avatar,.quest-account-main img")){img.src=picture("avatar",p);img.alt=nickname||words.fallback;}
 const title=$("#profileHeading");if(title)title.textContent=p.name||words.fallback;
 const subtitle=$("#page-profile .profile-hero-copy > p");
 if(subtitle)subtitle.textContent=nickname?"@"+nickname:"";
 const account=$(".quest-account-main strong");if(account)account.textContent=nickname||p.name||words.fallback;
 const greeting=$(".quest-mobile-greeting .quest-small-label");
 if(greeting)greeting.textContent=nickname?"🌸 "+words.welcome+", "+nickname+"!":words.welcome+"!";
 const h=$("#homePersonalGreeting");if(h)h.textContent=nickname?words.welcome+", "+nickname+"!":words.welcome+"!";
 const editButton=$("#profileEditButton");if(editButton)editButton.textContent=words.edit;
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
 d.innerHTML='<div class="personalize-head"><h2 id="personalizeTitle"></h2><button type="button" data-close aria-label="Close">×</button></div><form id="personalizeForm"><label class="personalize-label"><span id="personalizeNameText"></span><input id="personalizeName" name="name" maxlength="30" required autocomplete="name"></label><label class="personalize-label"><span id="personalizeNickText"></span><input id="personalizeNick" name="nickname" maxlength="30" required></label><h3 id="personalizeAvatarTitle"></h3><div id="personalizeAvatars" class="personalize-choices"></div><label class="personalize-upload"><span id="personalizeAvatarUploadTitle"></span><input id="personalizeAvatarFile" type="file" accept="image/jpeg,image/png,image/webp"></label><h3 id="personalizeCoverTitle"></h3><div id="personalizeCovers" class="personalize-choices personalize-covers"></div><label class="personalize-upload"><span id="personalizeCoverUploadTitle"></span><input id="personalizeCoverFile" type="file" accept="image/jpeg,image/png,image/webp"></label><p id="personalizeNote" class="personalize-note"></p><p id="personalizeError" role="status" aria-live="polite"></p><div class="personalize-actions"><button type="button" class="personalize-cancel" data-close></button><button type="submit" class="primary personalize-submit"></button></div></form>';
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
    draft[type+"Image"]=await shrink(file,type==="avatar"?180:900,type==="avatar"?180:310,type==="avatar"?65000:115000);
    draft[type]="custom";
    d.querySelector("#personalizeError").textContent="";
    renderChoices();
   }catch(error){
    d.querySelector("#personalizeError").textContent=error?.code==="INVALID_IMAGE"?t().image:t().error;
   }finally{event.target.value="";}
  });
 }
 document.body.appendChild(d);return d;
}
function translateDialog(){
 const d=$("#profilePersonalizationDialog");if(!d)return;
 const text=t(),labels={
  "#personalizeTitle":text.title,"#personalizeNameText":text.name,"#personalizeNickText":text.nickname,
  "#personalizeAvatarTitle":text.avatar,"#personalizeCoverTitle":text.cover,
  "#personalizeAvatarUploadTitle":text.photo,"#personalizeCoverUploadTitle":text.background,
  "#personalizeNote":text.note,".personalize-submit":text.save,".personalize-cancel":text.cancel
 };
 for(const [selector,value] of Object.entries(labels)){const node=d.querySelector(selector);if(node)node.textContent=value;}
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
}
function edit(){
 const d=makeDialog();draft=current();
 d.querySelector("#personalizeName").value=draft.name;d.querySelector("#personalizeNick").value=draft.nickname;
 d.querySelector("#personalizeError").textContent="";
 translateDialog();
 if(!d.open)d.showModal();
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
 const container=$("#page-profile .profile-hero-copy");
 if(container&&!$("#profileEditButton")){
  const btn=document.createElement("button");btn.id="profileEditButton";btn.type="button";btn.className="profile-edit-button";
  btn.addEventListener("click",edit);container.appendChild(btn);
 }
 const settings=$("#profileLanguageTitle")?.closest(".profile-settings-card");
 if(settings&&!$("#profileThemeRow")){
  const row=document.createElement("div");row.id="profileThemeRow";row.className="profile-theme-row";
  row.innerHTML='<strong id="profileThemeTitle"></strong><div class="profile-theme-buttons"><button type="button" data-profile-theme="light"></button><button type="button" data-profile-theme="dark"></button></div>';
  settings.appendChild(row);
  row.querySelectorAll("[data-profile-theme]").forEach(button=>button.addEventListener("click",()=>changeTheme(button.dataset.profileTheme)));
 }
 updateUI();
}
window.n5QuestPersonalization={current,normalize,edit,changeTheme,render:updateUI,mount,shrink};
mount();
$("#language")?.addEventListener("change",updateUI);
window.addEventListener("pageshow",updateUI);
})();
