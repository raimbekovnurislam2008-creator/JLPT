"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
test("course filters never unlock lessons and match titles or numbers",()=>{
 const window={};vm.runInNewContext(read("js/n5-course-browser.js"),{window});
 const m=window.n5QuestCourseBrowser.matches;
 assert.equal(m({text:"35. 料理",available:false,done:false},"35","all"),true);
 assert.equal(m({text:"35. 料理",available:false,done:false},"35","available"),false);
 assert.equal(m({text:"1. Первые слова",available:false,done:true},"СЛОВА","done"),true);
 assert.equal(m({text:"1. Первые слова",available:false,done:true},"нет","all"),false);
});
test("new scene assets and course browser are local and cached; calendar remains in analytics only",()=>{
 const html=read("index.html"),sw=read("sw.js"),css=read("css/n5-visual-refresh.css");
 assert.doesNotMatch(html,/id="profileVisitCalendar"/);assert.match(html,/id="n5AnalyticsCalendar"/);
 for(const p of ["css/n5-visual-refresh.css","js/n5-course-browser.js","assets/kitsune/moon-garden.svg","assets/anime/chapter-sakura.webp","assets/anime/chapter-torii.webp","assets/anime/chapter-fuji.webp"]){assert.ok(fs.existsSync(path.join(root,p)),p);assert.ok(sw.includes('"./'+p+'"'),p);}
 assert.match(css,/data-habitat="moon"/);assert.match(css,/data-theme="dark"/);
 assert.match(read("js/app.js"),/pos=20;pos<lessons.length;pos\+=10/);
});
test("refresh color pairs meet WCAG AA 4.5:1 for normal text",()=>{
 const rgb=s=>s.match(/[\da-f]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
 const luminance=s=>rgb(s).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 for(const [a,b] of [["382737","fffaf6"],["62515d","fffaf6"],["873c60","ffffff"],["245d48","e2f2e8"],["963347","fce6eb"],["f8edf3","2b2334"],["d3c1cc","2b2334"],["f0b6d0","352033"],["b6ebd0","213f36"],["ffc4ce","522d3a"]])assert.ok(ratio(a,b)>=4.5,a+"/"+b);
});
