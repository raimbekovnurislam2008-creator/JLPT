"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"../www");
const src=fs.readFileSync(path.join(root,"js/profile-personalize.js"),"utf8");
const css=fs.readFileSync(path.join(root,"css/profile-personalize.css"),"utf8");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const cloud=fs.readFileSync(path.join(root,"js/cloud-sync.js"),"utf8");
const quest=fs.readFileSync(path.join(root,"js/quest-next.js"),"utf8");
function harness(){
 let writes=0;
 const state={xp:875,done:[1,2],streak:5,personalization:{name:"Алина",nickname:"Ali",avatar:"mentor",cover:"sakura",theme:"light",updatedAt:55}};
 const elements=new Map();
 function element(tag="div"){
  const subs={};
  return {tagName:tag.toUpperCase(),style:{properties:{},setProperty(k,v){this.properties[k]=v;}},dataset:{},
    className:"",value:"",textContent:"",src:"",alt:"",open:false,children:[],_handlers:{},
    setAttribute(n,v){this[n]=v;},addEventListener(n,cb){this._handlers[n]=cb;},
    appendChild(el){this.children.push(el);return el;},replaceChildren(...v){this.children=v;},
    querySelector(sel){return subs[sel]??=(element());},
    querySelectorAll(){return [];},
    closest(){return elements.get("settings")},showModal(){this.open=true;},close(){this.open=false;}
  };
 }
 for(const key of ["#language","#page-profile .profile-hero-copy","#profileLanguageTitle","#page-profile .profile-hero",".quest-account-cover","#profileHeading","#page-profile .profile-hero-copy > p",".quest-account-main strong",".quest-mobile-greeting .quest-small-label","#homePersonalGreeting"])
  elements.set(key,element(key==="#language"?"select":"div"));
 elements.get("#language").value="ru";
 const profile=elements.get("#page-profile .profile-hero-copy");
 const settings=element();elements.set("settings",settings);
 const htmlRoot={dataset:{},style:{}};
 const document={
  documentElement:htmlRoot,
  body:{appendChild(el){elements.set("#"+el.id,el);}},
  createElement:tag=>element(tag),
  querySelector:selector=>elements.get(selector)||null,
  querySelectorAll:sel=>sel==="[data-profile-theme]"?[]:
    sel===".profile-cover-photo"?[elements.get("coverPhoto")||elements.set("coverPhoto",element("img")).get("coverPhoto")]:
    sel===".profile-avatar,.quest-account-main img"?[elements.get("avatar")||elements.set("avatar",element("img")).get("avatar")]:[]
 };
 const win={save(){writes++;},addEventListener(){}};
 vm.runInNewContext(src,{document,window:win,state,console,URL,Image:function(){}},{filename:"profile-personalize.js"});
 return {api:win.n5QuestPersonalization,state,elements,root:htmlRoot,getWrites:()=>writes};
}
test("nickname, real name and cover are read from saved state and shown in greetings",()=>{
 const h=harness();
 assert.equal(h.elements.get("#homePersonalGreeting").textContent,"С возвращением, Ali!");
 assert.equal(h.elements.get("#profileHeading").textContent,"Алина");
 assert.equal(h.elements.get(".quest-account-main strong").textContent,"Ali");
 assert.ok(h.elements.get("#page-profile .profile-hero").style.properties["--profile-cover"].includes("journey-fuji-sakura"));
});
test("theme switch persists without touching XP, streak, or completed lessons",()=>{
 const h=harness();
 h.api.changeTheme("dark");
 assert.equal(h.root.dataset.theme,"dark");
 assert.equal(h.state.personalization.theme,"dark");
 assert.equal(h.getWrites(),1);
 assert.equal(h.state.xp,875);
 assert.deepEqual(h.state.done,[1,2]);
 assert.equal(h.state.streak,5);
 h.api.changeTheme("dark");
 assert.equal(h.getWrites(),1);
 h.api.changeTheme("light");
 assert.equal(h.root.dataset.theme,"light");
 assert.equal(h.getWrites(),2);
});
test("user fields, custom images, and preset choices are validated for safe rendering",()=>{
 const h=harness();
 const good="data:image/jpeg;base64,"+"A".repeat(160);
 const edited=h.api.normalize({name:"  <script>ユーザー  ",nickname:"  Shin  ",avatar:"custom",avatarImage:good,cover:"custom",coverImage:good,theme:"dark",updatedAt:100});
 assert.equal(edited.name,"scriptユーザー");
 assert.equal(edited.nickname,"Shin");
 assert.equal(edited.avatar,"custom");
 assert.equal(edited.cover,"custom");
 assert.equal(edited.avatarImage,good);
 assert.equal(edited.theme,"dark");
 const bad=h.api.normalize({nickname:"A".repeat(100),name:"X",avatar:"custom",cover:"custom",
  avatarImage:"javascript:alert(1)",coverImage:"https://evil.example/image",theme:"neon"});
 assert.equal(bad.nickname.length,30);
 assert.equal(bad.avatar,"mentor");
 assert.equal(bad.cover,"sakura");
 assert.equal(bad.theme,"light");
});
test("profile uses native existing N5 Quest save and Supabase's newest-profile-wins merge",()=>{
 assert.match(cloud,/merged\.personalization/);
 assert.match(cloud,/localPersonal/);
 assert.match(cloud,/remotePersonal/);
 assert.match(cloud,/updatedAt/);
 assert.match(cloud,/window\.n5QuestPersonalization\?\.render\(\)/);
 assert.match(quest,/window\.n5QuestPersonalization\?\.render\(\)/);
 assert.match(src,/window\.save\(\)/);
});
test("CSS includes dark mode and light mode, upload dialog and responsive layout",()=>{
 assert.match(css,/html\[data-theme="dark"\]/);
 assert.match(css,/\.profile-personalize-dialog/);
 assert.match(css,/\.personalize-choice\[aria-pressed="true"\]/);
 assert.match(css,/#page-profile \.profile-hero > \.profile-cover-photo/);
 assert.match(css,/@media\(max-width:600px\)/);
 assert.ok(html.includes('id="homePersonalGreeting"'));
 assert.ok(html.indexOf('src="js/profile-personalize.js"')>html.indexOf('src="js/quest-next.js"'));
 assert.ok(html.includes('href="css/profile-personalize.css"'));
 assert.ok(sw.includes('"./js/profile-personalize.js"'));
 assert.ok(sw.includes('"./css/profile-personalize.css"'));
});

test("permanent profile pencil sits inside header and invokes editor",()=>{
 const start=html.indexOf('<div class="profile-hero">');
 const end=html.indexOf('<div class="profile-hero-copy">',start);
 assert.ok(start>0&&end>start);
 const header=html.slice(start,end);
 assert.match(header,/id="profileEditButton"/);
 assert.match(header,/onclick="window\.n5QuestPersonalization\?\.edit\(\)"/);
 assert.match(header,/<svg[\s\S]*<path/);
 assert.match(css,/#page-profile \.profile-hero #profileEditButton/);
 assert.match(css,/position:absolute!important/);
 assert.match(src,/editButton\.setAttribute\("aria-label",words\.edit\)/);
 assert.doesNotMatch(src,/editButton\.textContent=words\.edit/);
});

test("profile cover can be positioned, zoomed and fully contained without affecting progress",()=>{
 const h=harness();
 const legacy=h.api.normalize({});
 assert.equal(legacy.coverFit,"cover");
 assert.equal(legacy.coverX,50);
 assert.equal(legacy.coverY,50);
 assert.equal(legacy.coverZoom,100);
 const p=h.api.normalize({coverFit:"contain",coverX:25,coverY:82,coverZoom:175});
 assert.equal(p.coverFit,"contain");
 assert.equal(p.coverX,25);
 assert.equal(p.coverY,82);
 assert.equal(p.coverZoom,175);
 const img=h.elements.get("coverPhoto");
 assert.match(img.src,/journey-fuji-sakura/);
 assert.equal(img.style.objectFit,"cover");
 assert.equal(img.style.objectPosition,"50% 50%");
 assert.equal(img.style.transform,"scale(1)");
 assert.equal(h.state.xp,875);
 assert.deepEqual(h.state.done,[1,2]);
 assert.equal(h.getWrites(),0);
});
test("malformed imported cover settings are clamped and cannot inject CSS",()=>{
 const h=harness();
 const p=h.api.normalize({coverFit:"url(javascript:alert(1))",coverX:-400,coverY:500,coverZoom:100000});
 assert.equal(p.coverFit,"cover");
 assert.equal(p.coverX,0);
 assert.equal(p.coverY,100);
 assert.equal(p.coverZoom,250);
 const p2=h.api.normalize({coverFit:"contain",coverX:"not a number",coverY:null,coverZoom:NaN});
 assert.equal(p2.coverFit,"contain");
 assert.equal(p2.coverX,50);
 assert.equal(p2.coverZoom,100);
});
test("cover photo is not tinted and upload preserves original aspect ratio",()=>{
 assert.match(html,/<div class="quest-account-cover"><img class="profile-cover-photo"/);
 assert.match(html,/<div class="profile-hero">\s*<img class="profile-cover-photo"/);
 assert.match(css,/\.profile-hero\{background:#202631!important;\}/);
 assert.match(css,/\.quest-account-cover\{background:#202631!important;\}/);
 assert.doesNotMatch(css,/\.profile-hero\{[^}]*linear-gradient/);
 assert.match(css,/\.personalize-cover-preview\{/);
 assert.match(css,/touch-action:none/);
 assert.match(src,/ctx\.drawImage\(image,0,0,canvas\.width,canvas\.height\)/);
 assert.match(src,/Math\.min\(1,maxDimension\/Math\.max\(image\.naturalWidth,image\.naturalHeight\)\)/);
 assert.match(src,/wireCoverEditor\(d\)/);
 for(const prop of ["coverFit","coverX","coverY","coverZoom"])
   assert.ok(src.includes(prop),"Missing cover setting "+prop);
 assert.match(src,/draft\[key\]=Number\(event\.target\.value\)/);
 assert.match(src,/Object\.assign\(draft,\{coverFit:"cover",coverX:50,coverY:50,coverZoom:100\}\)/);
 assert.match(src,/state\.personalization=normalize\(\{\.\.\.draft,name,nickname,updatedAt:Date\.now\(\)\}\)/);
});
