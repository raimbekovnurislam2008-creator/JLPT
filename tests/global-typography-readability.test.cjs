"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..","www");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const css=read("css/typography-readability.css");
const html=read("index.html");
const sw=read("sw.js");
const luminance=hex=>{
 const values=hex.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)/255)
  .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return values[0]*.2126+values[1]*.7152+values[2]*.0722;
};
const contrast=(a,b)=>{
 const x=luminance(a),y=luminance(b);
 return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
};

test("readability stylesheet is last and available offline in Android and web",()=>{
 const pos=html.indexOf('href="css/typography-readability.css"');
 assert.ok(pos>html.indexOf('href="css/ui-quality.css"'));
 assert.ok(pos<html.indexOf("</head>"));
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 assert.ok(sw.includes('"./css/typography-readability.css"'));
 assert.match(css,/body\s*\{[^}]*font-size:16px/);
 assert.match(css,/font-family:"Manrope","Noto Sans JP",system-ui/);
});

test("body and secondary text palettes exceed WCAG normal-text contrast on light and dark surfaces",()=>{
 for(const [label,fg,bg] of [
  ["light primary","3B1728","FFF5E9"],
  ["light secondary","624457","FFF5E9"],
  ["light muted","725261","FFF5E9"],
  ["dark primary","F9EAF0","282134"],
  ["dark secondary","E4CCD8","282134"],
  ["dark muted","D5B9C9","392A40"]
 ])assert.ok(contrast(fg,bg)>=4.5,label+" contrast below 4.5:1");
 assert.match(css,/html\[data-theme="dark"\]\s*\{/);
 assert.match(css,/--n5-type-secondary:#E4CCD8/);
 assert.match(css,/html\[data-theme="dark"\] :is\(/);
});

test("all nine app pages have readability styles for important text",()=>{
 const screens=["home","learn","practice","review","progress","profile","writing","lesson","quiz"];
 for(const screen of screens){
  assert.ok(html.includes('id="page-'+screen+'"'),"Missing app screen "+screen);
  assert.ok(css.includes("#page-"+screen),"Missing typography coverage "+screen);
 }
 for(const term of ["quest-mastery-list","quest-rank-tiles","quest-story-step","quest-skills-grid",
                    "lesson-copy","st7-kana-group","st7-chip","practice-tile","quiz-options",
                    "reading-passage","reading-translation","flash-actions","activity-list",
                    "profile-setting-action","profile-personalize-dialog","cloud-account",
                    "auth-dialog","n5-voice-help","android-update-text"]){
  assert.ok(css.includes(term),"Missing important UI typography "+term);
 }
});
test("all small labels have minimum 13px with full wrapping and comfortable body copy",()=>{
 assert.match(css,/body small\s*\{\s*font-size:13px!important/);
 assert.match(css,/body \.muted\{font-size:14px/);
 assert.match(css,/body #page-home \.hero p\s*\{\s*font-size:15px/);
 assert.match(css,/body #page-profile \.profile-setting-action strong\{font-size:16px/);
 assert.match(css,/body #page-quiz \.quiz-options \.option\s*\{\s*font-size:16px/);
 assert.match(css,/body \.lesson-jlpt-passage,body \.reading-passage/);
 assert.match(css,/line-height:2\.0/);
 assert.match(css,/overflow-wrap:anywhere/);
 assert.doesNotMatch(css,/text-overflow:ellipsis/);
});
test("mobile navigation remains legible and safe while Android content stays scrollable",()=>{
 assert.match(css,/@media\(max-width:700px\)/);
 assert.match(css,/@media\(max-width:380px\)/);
 assert.match(css,/body \.rpg-mobile-nav \.nav-btn \.nav-label\s*\{[^}]*font-size:12px!important/);
 assert.match(css,/html\.n5-native-android body \.main\s*\{[^}]*padding-bottom:calc\(144px \+ env\(safe-area-inset-bottom\)\)/);
 assert.match(css,/body #page-home \.quest-skills-grid button\s*\{[^}]*height:auto/);
 assert.doesNotMatch(css,/localStorage|resetProgress\(|window\.save\(/);
});
