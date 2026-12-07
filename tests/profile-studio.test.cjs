"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.join(__dirname,"../www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=read("index.html");
const css=read("css/profile-studio.css");
const script=read("js/profile.js");
const personalize=read("js/profile-personalize.js");
const sw=read("sw.js");
const section=html.split('<section id="page-profile"')[1].split('<section id="page-writing"')[0];

test("profile is a coherent dashboard, not a rearranged collection of unbound labels",()=>{
 assert.match(html,/<section id="page-profile" class="page" data-profile-layout="studio"/);
 assert.doesNotMatch(section,/class="profile-page-heading"/);
 assert.match(section,/class="profile-hero"/);
 assert.match(section,/class="profile-metrics"/);
 assert.match(section,/class="profile-quick-stats profile-stats-grid"/);
 const hero=section.indexOf('class="profile-hero"');
 const manage=section.indexOf('class="profile-management-heading"');
 const settings=section.indexOf('class="profile-settings-grid"');
 const metrics=section.indexOf('class="profile-metrics"');
 const security=section.indexOf('class="profile-settings-card profile-danger-card profile-card-security"');
 assert.ok(hero>=0&&hero<metrics&&metrics<manage&&manage<settings&&settings<security,
   "Profile first, activity next, settings below, security last");
 assert.match(section,/class="profile-management-heading"/);
 for(const id of ["profileXP","profileStreak","profileLessons","profileHeading","profileEditButton","profileAccountTitle","profileLanguageTitle","profileUpdatesTitle","profileDataTitle","profileCloudHost","profileUpdateHost","language"]){
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,id);
 }
 for(const card of ["preferences","account","updates","security"]){
  assert.match(section,new RegExp('class="profile-settings-card [^"]*profile-card-'+card+'"'));
 }
});
test("existing real actions, theme injection, voice and account connectors survive",()=>{
 for(const hook of [
  'onclick="window.n5QuestPersonalization?.edit()"',
  "onclick=\"go('progress')\"",
  "onclick=\"go('writing')\"",
  'onclick="resetProgress()"',
  'href="https://github.com/raimbekovnurislam2008-creator/JLPT/releases"'
 ])assert.ok(section.includes(hook),hook);
 assert.match(personalize,/#profileLanguageTitle/);
 assert.match(personalize,/row\.id="profileThemeRow"/);
 assert.match(personalize,/state\.personalization=normalize/);
 assert.match(personalize,/window\.save\(\)/);
 assert.match(read("js/japanese-voice.js"),/#profileLanguageTitle/);
 assert.match(read("js/cloud-sync.js"),/profileCloudHost/);
 assert.match(read("js/android-updater.js"),/profileUpdateHost/);
});
test("avatar and custom cover remain editable, correctly painted and not tinted",()=>{
 assert.match(section,/<div class="profile-hero">\s*<img class="profile-cover-photo"/);
 assert.match(section,/class="profile-avatar"/);
 assert.match(css,/#page-profile \.profile-hero > \.profile-cover-photo\s*\{[^}]*filter:none!important/);
 assert.match(css,/#page-profile \.profile-hero::before,/);
 assert.match(css,/content:none!important/);
 assert.match(css,/\.profile-hero #profileEditButton/);
 assert.match(css,/\.profile-personalize-dialog/);
 assert.match(personalize,/paintCover\(image,p\)/);
 assert.match(personalize,/profileEditButton/);
});
test("XP, streak and completed lessons come from read-only real progress state",()=>{
 const nodes={};
 for(const id of ["#profileXP","#profileStreak","#profileLessons","#pageTitle"])nodes[id]={textContent:""};
 const translationKeys=["overviewTitle","metricsTitle","totalXp","streakLabel","manageTitle","releasesLink"];
 const labels=translationKeys.map(key=>({dataset:{profileI18n:key},textContent:""}));
 const nav=[{textContent:""}];
 const select={value:"ru",handlers:{},addEventListener(type,fn){this.handlers[type]=fn;},setAttribute(){}};
 const document={
  querySelector(sel){
   if(sel==="#language")return select;
   if(sel==="#page-profile.active")return {};
   return nodes[sel]||null;
  },
  querySelectorAll(sel){
   if(sel==="[data-profile-i18n]")return labels;
   if(sel==='.nav-btn[data-page="profile"] .nav-label')return nav;
   return [];
  }
 };
 const state={xp:2147,streak:8,done:[1,2,3,4],personalization:{name:"Mika"}};
 vm.runInNewContext(script,{document,window:{},state,Object});
 assert.equal(nodes["#profileXP"].textContent,"2147");
 assert.equal(nodes["#profileStreak"].textContent,"8");
 assert.equal(nodes["#profileLessons"].textContent,"4");
 assert.equal(labels[0].textContent,"Личный кабинет");
 select.value="en";select.handlers.change();
 assert.equal(labels[0].textContent,"Your dashboard");
 select.value="ja";select.handlers.change();
 assert.equal(labels[0].textContent,"マイページ");
 assert.equal(labels[5].textContent,"GitHubでリリースを見る");
 assert.equal(state.xp,2147);
 assert.equal(state.done.length,4);
 assert.doesNotMatch(script,/localStorage\.(?:setItem|removeItem)|state\.xp\s*=|state\.streak\s*=/);
});
test("new design has independent readable surfaces in dark and light themes",()=>{
 assert.match(css,/#page-profile\[data-profile-layout="studio"\]/);
 assert.match(css,/html\[data-theme="dark"\] #page-profile/);
 assert.match(css,/--ps-surface:#FFFCF9/);
 assert.match(css,/--ps-surface:#2B2634/);
 assert.match(css,/--ps-ink:#FAF1F7/);
 assert.match(css,/--ps-muted:#DBCDDA/);
 assert.match(css,/grid-template-areas:"preferences account" "preferences updates"/);
 assert.match(css,/@media\(max-width:900px\)/);
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/@media\(max-width:400px\)/);
 assert.match(css,/env\(safe-area-inset-bottom\)/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});
test("profile styles load after the Figma system and are precached offline",()=>{
 assert.ok(html.indexOf('href="css/profile-studio.css"')>html.indexOf('href="css/figma-icon-system.css"'));
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 assert.ok(sw.includes('"./css/profile-studio.css"'));
 assert.ok(section.includes('assets/iconly/profile.svg'));
 assert.ok(section.includes('assets/iconly/progress.svg'));
 assert.ok(section.includes('assets/japan/calligraphy-brush.svg'));
 assert.match(css,/body:has\(#page-profile\.active\) \.topbar\{display:none!important\}/);
 assert.match(css,/#page-profile\.active\[data-profile-layout="studio"\]/);
 assert.match(html,/<h2 id="profileHeading" tabindex="-1"/);
 const app=read("js/app.js");
 assert.match(app,/const focusTarget=page==="profile"\?\$\("#profileHeading"\)/);
 assert.match(app,/target\.querySelector\("h1,h2"\)/);
 assert.match(css,/#page-profile \.profile-metrics\{margin:25px 0 0\}/);
});
