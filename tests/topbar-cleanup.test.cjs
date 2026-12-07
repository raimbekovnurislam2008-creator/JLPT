"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=read("index.html"),app=read("js/app.js"),sw=read("sw.js"),css=read("css/topbar-cleanup.css");
test("the duplicate page heading, fire and XP row is hidden without losing data hooks",()=>{
 assert.ok(css.includes("body .app-shell > main.main > header.topbar{"));
 assert.ok(css.includes("display:none!important;"));
 assert.ok(html.includes('<header class="topbar">'));
 for(const id of ["pageTitle","streak","xp"])assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1,id);
 assert.ok(html.includes('<section id="page-profile" class="page" data-profile-layout="studio"'));
 assert.ok(html.includes('<div class="profile-hero">'));
 assert.ok(html.includes('href="css/topbar-cleanup.css"'));
 assert.ok(html.indexOf('href="css/topbar-cleanup.css"')>html.indexOf('href="css/study-pages.css"'));
 assert.ok(sw.includes('const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"'));
 assert.ok(sw.includes('"./css/topbar-cleanup.css"'));
});
test("navigation focuses visible page heading instead of hidden topbar and preserves profile",()=>{
 const begin=app.indexOf("function go(page){");
 const end=app.indexOf('document.querySelectorAll(".nav-btn").forEach(button=>button.onclick=',begin);
 assert.ok(begin>=0&&end>begin);
 const extract=app.slice(begin,end);
 const focused=[];
 const heading=name=>({attrs:new Map(),hasAttribute(k){return this.attrs.has(k)},setAttribute(k,v){this.attrs.set(k,v)},focus(){focused.push(name)}});
 const headings={learn:heading("learn"),profile:heading("profile")};
 const pages={};
 for(const p of ["home","learn","profile"]){
   const section={id:"page-"+p,active:p==="home",classList:{},querySelector(sel){assert.equal(sel,"h1,h2");return headings[p]||null}};
   section.classList.toggle=(cls,value)=>{if(cls==="active")section.active=value};
   pages[p]=section;
 }
 const hidden=heading("hidden topbar");
 const doc={querySelector(sel){if(sel===".page.active")return Object.values(pages).find(p=>p.active);return null},querySelectorAll(sel){return sel===".page"?Object.values(pages):[]}};
 const ctx={document:doc,window:{scrollTo(){},n5QuestProfile:{render(){}}},quizReturnPage:"practice",updatePageTitle(){},$:(s)=>s==="#profileHeading"?headings.profile:s==="#pageTitle"?hidden:pages[s.slice(6)]};
 vm.createContext(ctx);vm.runInContext(extract,ctx);
 vm.runInContext('go("learn")',ctx);
 assert.equal(focused.at(-1),"learn");
 assert.equal(headings.learn.attrs.get("tabindex"),"-1");
 vm.runInContext('go("profile")',ctx);
 assert.equal(focused.at(-1),"profile");
 assert.ok(!focused.includes("hidden topbar"));
});
