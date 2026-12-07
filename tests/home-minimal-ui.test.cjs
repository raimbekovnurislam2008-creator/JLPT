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

test("decorative rectangles on Home labels and achievements are removed",()=>{
 assert.match(css,/#page-home \.hero \.tag\{/);
 assert.match(css,/#page-home \.quest-rank-tiles > div,/);
 assert.match(css,/#page-home \.quest-reward-items > span\{/);
 assert.match(css,/#page-home \.quest-story-step\{/);
 assert.match(css,/#page-home \.quest-skills-grid button\{/);
 assert.match(css,/background:transparent!important;/);
 assert.match(css,/border:0!important;/);
 assert.match(css,/box-shadow:none!important;/);
});
test("Home banner text remains readable without a boxed frosted panel",()=>{
 assert.match(css,/#page-home \.hero::before\{/);
 assert.match(css,/#page-home \.hero-copy\{[^}]*background:transparent!important;/);
 assert.match(css,/html\[data-theme="dark"\] #page-home \.hero::before/);
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/linear-gradient\(180deg,transparent/);
});
test("study shortcuts remain real interactive buttons with keyboard focus",()=>{
 for(const call of ["startQuiz('vocab')","startQuiz('kanji')","startQuiz('grammar')","startQuiz('reading')","startQuiz('listening')","startMockExam('jlpt')","go('learn')"]){
  assert.ok(html.includes(call),"Missing Home interaction "+call);
 }
 assert.match(html,/<div class="quest-skills-grid">[\s\S]*?<button onclick="startQuiz\('vocab'\)"/);
 assert.match(css,/#page-home :is\(\.quest-skills-grid button,\.quest-story-step\):focus-visible/);
 assert.match(css,/#page-home \.quest-skills-grid button:hover strong/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
test("only Home decorative elements are unboxed, preserving other pages",()=>{
 assert.match(css,/#page-home \.quest-rank-tiles/);
 assert.match(css,/#page-home \.quest-reward-items/);
 assert.match(css,/#page-home \.quest-skills-grid/);
 assert.match(css,/body #page-home \.quest-skills-grid button \.quest-skill-icon/);
 assert.doesNotMatch(css,/localStorage|state\.done|resetProgress\(/);
 assert.match(sw,/n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})/);
});
