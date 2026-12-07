"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..","www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=read("index.html");
const css=read("css/photo-first-navigation.css");
const sw=read("sw.js");

test("new navigation/photo rules are loaded last and shipped offline",()=>{
 const i=html.indexOf('href="css/photo-first-navigation.css"');
 assert.ok(i>html.indexOf('href="css/audio-dark-contrast.css"'));
 assert.ok(i<html.indexOf("</head>"));
 assert.match(sw,/n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})/);
 assert.ok(sw.includes('"./css/photo-first-navigation.css"'));
});
test("all back buttons retain existing real destinations and a single existing icon",()=>{
 for(const [page,callback] of [
  ["writing","go('practice')"],
  ["lesson","go('learn')"],
  ["quiz","go(quizReturnPage)"]
 ]){
  const section=html.split('id="page-'+page+'"')[1]?.split("</section>")[0]||"";
  assert.ok(section.includes('class="back-btn"'),"Missing back button: "+page);
  assert.ok(section.includes(callback),"Back destination changed: "+page);
 }
 assert.match(css,/body :is\(#page-writing,#page-lesson,#page-quiz\) > \.back-btn\s*\{/);
 assert.match(css,/body :is\(#page-writing,#page-lesson,#page-quiz\) > \.back-btn::before\s*\{/);
 assert.match(css,/background:var\(--control-icon\) center\/17px 17px no-repeat/);
 assert.doesNotMatch(css,/content:"←"/);
 assert.match(css,/\.back-btn:focus-visible/);
 assert.match(css,/min-height:48px/);
});
test("photo banners preserve original anime illustrations without crimson photo overlays",()=>{
 const names=[
  "hero-anime-mentor-fuji.webp",
  "journey-fuji-sakura.webp",
  "chapter-sakura.webp",
  "chapter-village.webp"
 ];
 for(const name of names)assert.ok(css.includes(name),"Photo no longer referenced: "+name);
 assert.match(css,/#page-home \.hero\s*\{[^}]*background:url/);
 assert.match(css,/#page-learn \.path-banner::before/);
 assert.match(css,/#page-practice \.practice-banner::before/);
 assert.match(css,/background:#FFF8F1!important/);
 assert.match(css,/background-image:none!important/);
 assert.match(css,/mask-image:linear-gradient\(to right,transparent/);
 assert.doesNotMatch(css,/#(?:592238|A74743|5D213C|B44845|57213A|A54943|3B172855|8C304810)/i);
});
test("profile background is not tinted and photograph remains separately adjustable",()=>{
 assert.match(html,/<img class="profile-cover-photo"/);
 assert.match(css,/#page-profile \.profile-hero::before\s*\{[^}]*content:none!important/);
 assert.match(css,/#page-profile \.profile-hero > \.profile-cover-photo\s*\{[^}]*filter:none!important/);
 assert.match(css,/opacity:1!important/);
 assert.doesNotMatch(css,/\.profile-cover-photo\s*\{[^}]*display:none/);
});
test("mobile and dark mode keep readable text, actions and original illustrations",()=>{
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/#page-learn \.path-banner,[\s\S]*?#page-practice \.practice-banner\s*\{[^}]*padding-top:135px!important/);
 assert.match(css,/html\[data-theme="dark"\] #page-home \.hero::before/);
 assert.match(css,/html\[data-theme="dark"\] #page-learn \.path-banner/);
 assert.match(css,/html\[data-theme="dark"\] body :is\(#page-writing,#page-lesson,#page-quiz\) > \.back-btn/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(css,/body :is\(#page-writing,#page-lesson,#page-quiz\) > \.back-btn:focus-visible/);
 assert.doesNotMatch(css,/localStorage|resetProgress\(|window\.save\(/);
});
