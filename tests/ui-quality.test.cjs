"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..","www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const html=read("index.html");
const css=read("css/ui-quality.css");
const sw=read("sw.js");
function luminance(hex){
 const parts=hex.match(/[\da-f]{2}/gi);
 if(!parts||parts.length!==3)throw Error("Invalid RGB hex: "+hex);
 const values=parts.map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
 return .2126*values[0]+.7152*values[1]+.0722*values[2];
}
function contrast(fg,bg){const a=luminance(fg),b=luminance(bg);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
test("theme-aware icon wrappers exist on quick actions, practice, profile and stats",()=>{
 assert.equal((html.match(/class="n5-icon-chip"/g)||[]).length,18);
 assert.equal((html.match(/<span class="n5-icon-chip" aria-hidden="true"><img class="quick-icon"/g)||[]).length,4);
 assert.equal((html.match(/<span class="n5-icon-chip" aria-hidden="true"><img class="tile-symbol"/g)||[]).length,7);
 assert.equal((html.match(/class="profile-card-header"><span class="n5-icon-chip"/g)||[]).length,4);
 assert.match(css,/html\[data-theme="dark"\] \.n5-icon-chip/);
 assert.match(css,/filter:brightness\(0\) invert\(1\)/);
});
test("new cross-platform CSS loads last and is available offline",()=>{
 assert.ok(html.indexOf('href="css/ui-quality.css"')>html.indexOf('href="css/icon-harmony.css"'));
 assert.ok(sw.includes('"./css/ui-quality.css"'));
 assert.ok(sw.includes('n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})'));
 assert.match(css,/html\.n5-native-android/);
 assert.match(css,/#profileUpdateHost \.android-update-panel/);
 assert.match(css,/@media\(max-width:680px\)/);
 assert.match(css,/env\(safe-area-inset-bottom\)/);
});
test("contrast for fixed dark content palette is readable",()=>{
 assert.ok(contrast("F8EAF1","2C2235")>=7,"Dark card heading contrast");
 assert.ok(contrast("D0B9C9","2C2235")>=4.5,"Dark card secondary text contrast");
 assert.ok(contrast("71384B","FFF0E3")>=4.5,"Light icon contrast");
});
test("active navigation, keyboard focus, narrow screen labels and tap targets are styled",()=>{
 assert.match(css,/\.rpg-mobile-nav \.nav-btn \.nav-label/);
 assert.match(css,/overflow-wrap:anywhere/);
 assert.match(css,/:focus-visible/);
 assert.match(css,/min-height:44px/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
 assert.ok(html.includes('id="profileEditButton"'));
 assert.ok(html.includes('tabindex="-1"'),"Page title should be keyboard-focusable on navigation");
});
test("UI-only change preserves working quiz hooks and study storage",()=>{
 for(const token of ["startQuiz('vocab')","startQuiz('kanji')","startQuiz('grammar')","startQuiz('reading')","startQuiz('listening')","startMockExam('jlpt')","id=\"writingCanvas\"","id=\"profileCloudHost\""])
  assert.ok(html.includes(token),token);
 assert.doesNotMatch(css,/localStorage|fetch\(|supabase/);
});
