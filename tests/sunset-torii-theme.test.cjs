"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"../www");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const css=fs.readFileSync(path.join(root,"css/theme-sunset-torii.css"),"utf8");
const sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const manifest=JSON.parse(fs.readFileSync(path.join(root,"manifest.webmanifest"),"utf8"));
const jsFiles=["js/app.js","js/cloud-sync.js","js/android-updater.js","js/profile.js","js/quest-next.js"];

test("Sunset Torii CSS loads after existing themes and before application JavaScript",()=>{
  const sunset=html.indexOf('href="css/theme-sunset-torii.css"');
  assert.ok(sunset>0,"Sunset stylesheet missing");
  assert.ok(sunset>html.indexOf('href="css/quest-next.css"'));
  assert.ok(sunset<html.indexOf('src="js/app.js"'));
  assert.equal((html.match(/href="css\/theme-sunset-torii\.css"/g)||[]).length,1);
});
test("warm burgundy, torii orange and cream colors are defined and shared across major pages",()=>{
  for(const color of ["#3B1728","#8C3048","#C95240","#E46F50","#F5B677","#FFF5E9"]){
    assert.ok(css.includes(color),"Missing palette "+color);
  }
  for(const selector of [".sidebar",".topbar","#page-home .hero",".quest-overview-card",
     ".quest-progress-ring",".quest-story-step",".quest-skills-grid",
     "#page-learn .path-banner",".lesson-card","#page-practice .practice-banner",
     "#page-quiz .quiz-panel","#page-profile .profile-hero",
     "#profileUpdateHost .android-update-panel",".rpg-mobile-nav"]){
    assert.ok(css.includes(selector),"Missing themed selector "+selector);
  }
  assert.match(css,/@media\s*\(max-width:700px\)/);
  assert.match(css,/:focus-visible/);
});
test("quiz right/wrong states stay distinct and visible",()=>{
  assert.match(css,/#page-quiz \.quiz-options \.option\.correct\{[^}]*#E3F6E6/);
  assert.match(css,/#page-quiz \.quiz-options \.option\.wrong\{[^}]*#FDECE9/);
});
test("PWA and Android share status bar and saved offline theme",()=>{
  assert.equal(manifest.theme_color,"#3B1728");
  assert.equal(manifest.background_color,"#FFF5E9");
  assert.match(html,/meta name="theme-color" content="#3B1728"/);
  assert.match(sw,/"\.\/css\/theme-sunset-torii\.css"/);
  assert.match(sw,/n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})/); // Icon harmony assets require a refreshed offline cache.
});
test("existing learning, profile, cloud and updater remain wired",()=>{
  for(const file of jsFiles) assert.match(html,new RegExp('src="'+file.replace(".","\\.")+'"'));
  for(const id of ["page-home","page-learn","page-practice","page-review","page-progress",
     "page-profile","profileCloudHost","profileUpdateHost","language","lessonList",
     "questProgressPercent","questContinueButton"]){
    assert.ok(html.includes('id="'+id+'"'),"Core UI missing "+id);
  }
  assert.match(css,/#profileUpdateHost \.android-update-check/);
  assert.doesNotMatch(css,/display:\s*none[^}]*#profileUpdateHost/);
});

test("legacy green action overrides are neutralized by final Sunset rules",()=>{
  for(const selector of [
    "body .cloud-btn:not(.secondary)",
    "body .cloud-btn.secondary",
    "body #profileCloudHost .cloud-btn:not(.secondary)",
    "body .practice-tile .primary",
    "body .weak-topic button",
    "body .flash-actions button.good",
    "body #profileUpdateHost .android-update-check"
  ]) assert.ok(css.includes(selector),"Missing final override "+selector);
  assert.match(css,/--rpg-accent:#C95240/);
  assert.match(css,/--purple:#C95240/);
  assert.match(css,/--green:#BD7057/);
});
test("decorative course and example stripes are removed without removing quiz feedback",()=>{
  assert.match(css,/body \.lesson-card:not\(\.locked\)::before\{content:none!important;display:none!important\}/);
  assert.match(css,/body \.path-chapter\{border-inline-start:0;border-left:0\}/);
  assert.match(css,/body \.lesson-panel \.example\{border-inline-start:0;border-left:0/);
  assert.match(css,/body \.feedback\.success/);
  assert.match(css,/body \.feedback\.error/);
});
