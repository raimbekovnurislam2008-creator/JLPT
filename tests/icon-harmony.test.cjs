"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..","www");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const css=fs.readFileSync(path.join(root,"css/icon-harmony.css"),"utf8");
test("all local functional SVG icons are clean, palette-consistent, and valid 24px outline glyphs",()=>{
 const dir=path.join(root,"assets/icons");
 const names=fs.readdirSync(dir).filter(x=>x.endsWith(".svg"));
 assert.equal(names.length,51);
 for(const name of names){
  const svg=fs.readFileSync(path.join(dir,name),"utf8");
  if(name==="kanji.svg"){assert.match(svg,/viewBox="0 0 38\.427 38\.427"/);assert.match(svg,/fill="#71384B"/);assert.equal((svg.match(/<path d=/g)||[]).length,3);assert.doesNotMatch(svg,/<script|<foreignObject|onload=/i);continue;}
  assert.match(svg,/viewBox="0 0 24 24"/,name);
  assert.match(svg,/stroke="#71384B"/,name);
  assert.match(svg,/stroke-width="1\.9"/,name);
  assert.doesNotMatch(svg,/linearGradient|<rect[^>]*rx="18"|#EAF3E3|#18332D/,name);
  assert.match(svg,/<(?:path|rect|circle|polygon|polyline|line|ellipse)\b/,name);
 }
});
test("home skill action images share the same assets as the rest of the UI",()=>{
 const iconNames=["vocabulary","kanji","grammar","reading","listening","exam"];
 for(const icon of iconNames)
  assert.match(html,new RegExp('<span class="quest-skill-icon" aria-hidden="true"><img src="assets/icons/'+icon+'\\.svg"'));
 assert.equal((html.match(/class="quest-skill-icon" aria-hidden="true"/g)||[]).length,6);
 for(const hook of ['startQuiz(\'vocab\')','startQuiz(\'kanji\')','startQuiz(\'grammar\')','startQuiz(\'reading\')','startQuiz(\'listening\')',"startMockExam('jlpt')"])
  assert.ok(html.includes(hook),hook);
});
test("icon harmony stylesheet is last and precached by service worker",()=>{
 assert.match(html,/href="css\/icon-harmony\.css"/);
 assert.ok(html.indexOf('href="css/icon-harmony.css"')>html.indexOf('href="css/profile-personalize.css"'));
 assert.match(sw,/n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})/);
 assert.ok(sw.includes('"./css/icon-harmony.css"'));
 assert.match(css,/html\[data-theme="dark"\]/);
 assert.match(css,/\.sidebar \.nav-btn \.rpg-nav-icon/);
 assert.match(css,/\.rpg-mobile-nav \.nav-btn \.rpg-nav-icon/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
test("unused preview button asset images no longer use the green theme",()=>{
 const dir=path.join(root,"assets/buttons");
 const names=fs.readdirSync(dir).filter(x=>x.endsWith(".svg"));
 assert.equal(names.length,24);
 for(const name of names){
  const svg=fs.readFileSync(path.join(dir,name),"utf8");
  assert.doesNotMatch(svg,/#25806B|#145C4E|#4E8B69|#216C56|#173A32/,name);
  assert.doesNotMatch(svg,/translate\(253 14\)/,name);
 }
});
