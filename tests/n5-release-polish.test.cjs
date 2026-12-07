"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),html=read("index.html"),css=read("css/n5-release-polish.css");
test("practice groups preserve all original controls and put skills first",()=>{
 const ids=["n5PracticeSkills","n5PracticeExams","n5PracticeTools","n5PracticeLibrary"];
 assert.ok(ids.every((id,i)=>i===0||html.indexOf('id="'+id+'"')>html.indexOf('id="'+ids[i-1]+'"')));
 for(const id of [...ids,"n5AnalyticsPanel","n5ChallengePanel","n5Intensive","n5PrepDashboard"]){assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1);assert.ok(html.includes('data-n5-jump="'+id+'"'));}
 for(const id of ["n5PrepPracticeStart","n5IntensiveShortcut","n5VisualOpen","n5ConversationOpen","n5DictionaryOpen","grammarGuide","jlptVariant","natVariant"])assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1);
 assert.match(html,/<details class="card n5-library-fold">/);assert.ok(html.indexOf('class="profile-metrics"')<html.indexOf('id="n5KitsunePanel"'));
});
test("section jumps open the reference, focus headings and refuse absent targets",()=>{
 const heading={hasAttribute:()=>false,setAttribute(k,v){this[k]=v;},focus(){this.focused=true;}},details={},section={closest:()=>({}),querySelector:s=>s==="details"?details:heading,scrollIntoView(){this.scrolled=true;}};
 const ctx={window:{addEventListener(){}},document:{getElementById:id=>id==="n5PracticeLibrary"?section:null,querySelectorAll:()=>[],querySelector:()=>null}};
 vm.runInNewContext(read("js/n5-release-polish.js"),ctx);
 assert.equal(ctx.window.n5QuestPolish.jump("n5PracticeLibrary"),true);assert.equal(details.open,true);assert.equal(heading.focused,true);assert.equal(section.scrolled,true);assert.equal(ctx.window.n5QuestPolish.jump("missing"),false);
});
test("responsive theme and actual daily accuracy graph are packaged offline",()=>{
 assert.match(css,/html\[data-theme="dark"\]/);assert.match(css,/@media\(max-width:480px\)/);assert.match(css,/:focus-visible/);assert.match(css,/min-height:44px/);assert.match(css,/prefers-reduced-motion/);
 assert.ok(html.indexOf('href="css/n5-release-polish.css"')>html.indexOf('href="css/profile-visit-calendar.css"'));
 for(const file of ["css/n5-release-polish.css","js/n5-release-polish.js"])assert.ok(read("sw.js").includes('"./'+file+'"'));
 assert.match(html,/id="n5AnalyticsTrend"/);assert.match(read("js/n5-analytics-ui.js"),/d\.accuracy/);
});
test("dictionary preserves Japanese voiced kana and handles macrons",()=>{
 const window={};vm.runInNewContext(read("js/n5-dictionary.js"),{window});const api=window.n5QuestDictionary;
 assert.notEqual(api.norm("か"),api.norm("が"));assert.notEqual(api.norm("は"),api.norm("ぱ"));assert.equal(api.norm("ガ"),api.norm("が"));assert.equal(api.norm("gakkō"),"gakko");
});
