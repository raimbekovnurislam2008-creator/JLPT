"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"../www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=read("index.html");
const css=read("css/figma-icon-system.css");
const sw=read("sw.js");
const names=["back","home","learn","practice","review","profile","progress"];

test("seven original 24px Iconly vector shapes exist and stay safe offline",()=>{
 for(const name of names){
  const svg=read("assets/iconly/"+name+".svg");
  assert.match(svg,/viewBox="0 0 24 24"/,name);
  assert.match(svg,/fill="#141421"/,name);
  assert.match(svg,/<path d="M/,name);
  assert.doesNotMatch(svg,/<script|<foreignObject|(?:href|src)="https?:|onload=|<image/i,name);
  assert.ok(svg.length>600,name+" must not be a placeholder");
 }
});

test("Figma icon stylesheet loads after the photo and typography fixes",()=>{
 const last=html.indexOf('href="css/figma-icon-system.css"');
 assert.ok(last>html.indexOf('href="css/photo-first-navigation.css"'));
 assert.ok(last<html.indexOf("</head>"));
 assert.equal((html.match(/href="css\/figma-icon-system\.css"/g)||[]).length,1);
 assert.match(css,/html\[data-theme="dark"\]/);
 assert.match(css,/\.sidebar \.nav-btn \.rpg-nav-icon/);
 assert.match(css,/\.rpg-mobile-nav \.nav-btn \.rpg-nav-icon/);
 assert.match(css,/filter:brightness\(0\) invert\(1\)!important/);
 assert.match(css,/\.back-btn::before/);
 assert.match(css,/--control-icon:url\("\.\.\/assets\/iconly\/back\.svg"\)/);
});

test("side navigation and five bottom tabs use unified Iconly drawings",()=>{
 const fixed=["home","learn","practice","review","profile"];
 for(const name of fixed){
  assert.ok((html.match(new RegExp('src="assets/iconly/'+name+'\\.svg"','g'))||[]).length>=2,name+" reused on both menus");
 }
 for(const name of ["progress"]){
  assert.ok(html.includes('src="assets/iconly/'+name+'.svg"'));
 }
 const mobile=html.slice(html.indexOf('class="rpg-mobile-nav"'));
 for(const name of fixed){
  assert.ok(mobile.includes('assets/iconly/'+name+'.svg'),"mobile "+name);
 }
});

test("kanji writing uses the uploaded Japan Icons calligraphy brush",()=>{
 const brush=read("assets/japan/calligraphy-brush.svg");
 assert.match(brush,/viewBox="0 0 80 80"/);
 assert.match(brush,/<path d="M75\.3378 10\.3079/);
 assert.ok((html.match(/assets\/japan\/calligraphy-brush\.svg/g)||[]).length>=3);
 assert.ok(sw.includes('"./assets/japan/calligraphy-brush.svg"'));
});

test("Japanese kamon accents use supplied original vectors and never catch clicks",()=>{
 for(const name of ["shippo","moon"]){
  const svg=read("assets/kamon/"+name+".svg");
  assert.match(svg,/viewBox="0 0 240 240"/);
  assert.doesNotMatch(svg,/<script|<foreignObject|onload=/i);
  assert.match(css,new RegExp('assets/kamon/'+name+'\\.svg'));
 }
 assert.match(css,/pointer-events:none/);
 assert.match(css,/html\[data-theme="dark"\] #page-home \.quest-rank::after/);
 assert.match(css,/#page-home \.quest-rewards::after/);
});

test("all nine exported SVGs and stylesheet are fully cached for Android PWA",()=>{
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 assert.match(sw,/"\.\/css\/figma-icon-system\.css"/);
 for(const name of names)assert.ok(sw.includes('"./assets/iconly/'+name+'.svg"'),name);
 for(const name of ["shippo","moon"])assert.ok(sw.includes('"./assets/kamon/'+name+'.svg"'),name);
});

test("navigation remains accessible and routes keep click handlers",()=>{
 for(const route of ["home","learn","practice","review","profile"]){
  assert.match(html,new RegExp('data-page="'+route+'"'));
 }
 for(const dest of ["go('practice')","go('learn')","go(quizReturnPage)"])
  assert.ok(html.includes(dest),"back destination was changed: "+dest);
 assert.match(css,/:focus-visible/);
 assert.match(css,/@media\(max-width:380px\)/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.doesNotMatch(css,/localStorage|deleteProgress|resetProgress/);
});
