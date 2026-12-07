"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..","www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=read("index.html");
const css=read("css/ui-quality.css");
const quest=read("css/quest-next.css");
const legacy=read("css/rpg-theme.css");
const sw=read("sw.js");

test("681–700px gap between sidebar and bottom navigation is closed",()=>{
 assert.match(quest,/@media\s*\(max-width:700px\)/);
 assert.match(legacy,/@media\s*\(max-width:680px\)/);
 assert.match(css,/@media\(min-width:681px\) and \(max-width:700px\)\s*\{/);
 const bridge=css.split("@media(min-width:681px) and (max-width:700px)")[1].split("@media(max-width:700px)")[0];
 assert.match(bridge,/body \.main\s*\{[^}]*width:100%;margin-left:0/);
 assert.match(bridge,/\.sidebar\s*\{display:none!important\}/);
 assert.match(bridge,/\.rpg-mobile-nav\s*\{[^}]*display:grid/);
 assert.match(bridge,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 assert.match(bridge,/\.rpg-mobile-nav \.nav-btn\s*\{[^}]*min-height:58px/);
 assert.match(bridge,/html\[data-theme="dark"\] \.rpg-mobile-nav/);
});
test("mobile tab labels wrap and retain five working navigation controls",()=>{
 const nav=html.split('<nav class="rpg-mobile-nav"')[1]?.split("</nav>")[0]||"";
 assert.equal((nav.match(/<button /g)||[]).length,5);
 for(const page of ["home","learn","practice","review","profile"]){
  assert.ok(nav.includes('data-page="'+page+'"'),"Missing "+page);
  assert.ok(nav.includes("go('"+page+"')"),"Missing click for "+page);
 }
 assert.match(css,/\.rpg-mobile-nav \.nav-btn \.nav-label\s*\{[^}]*white-space:normal/);
 assert.match(css,/overflow-wrap:anywhere/);
 assert.match(css,/env\(safe-area-inset-bottom\)/);
});
test("dashboard badges, quiz buttons, profile copy and learning chips can wrap",()=>{
 for(const selector of [
  "#page-home .quest-mastery-list strong",
  "#page-home .quest-rank-tiles > div",
  "#page-home .quest-reward-items small",
  "#page-home .quest-skills-grid > button",
  "#page-home .quest-continue-copy",
  ".st7-kana-sample",
  ".st7-slot,.st7-chip",
  ".st7-sentence-controls button",
  "#page-quiz .quiz-options .option",
  "#page-writing .writing-tools button",
  "#page-profile .profile-setting-copy"
 ])assert.ok(css.includes(selector),"Missing responsive rule "+selector);
 assert.match(css,/\.st7-slot,\.st7-chip\s*\{[^}]*white-space:normal/);
 assert.match(css,/\.topbar h1\s*\{[^}]*overflow-wrap:anywhere/);
 assert.match(css,/@media\(max-width:380px\)/);
 assert.match(css,/\.st7-kana-study\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
});
test("responsive changes are presentation only and shipped to offline web and Android",()=>{
 assert.match(sw,/n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})/);
 assert.ok(sw.includes('"./css/ui-quality.css"'));
 assert.match(html,/href="css\/ui-quality\.css"/);
 assert.match(css,/html\.n5-native-android body \.main/);
 assert.doesNotMatch(css,/localStorage|resetProgress\(|window\.save\(/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
