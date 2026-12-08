"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
for(const file of ["n5-kanji-stroke-data","n5-kanji-stroke-data-2","n5-kanji-stroke-data-3","n5-kanji-stroke"])vm.runInNewContext(read("js/"+file+".js"),{window});const api=window.n5QuestStroke;
test("24 imported KanjiVG characters have ordered stroke paths and attribution",()=>{
 assert.equal(Object.keys(window.n5QuestStrokeData).length,24);
 const expected={"一":1,"二":2,"三":3,"四":5,"五":4,"六":4,"七":2,"八":2,"九":2,"十":2,"百":6,"千":3,"万":3,"年":6,"月":4,"日":4,"火":4,"水":4,"木":4,"金":8,"土":3,"山":3,"川":3,"人":2};
 for(const [c,n] of Object.entries(expected)){assert.equal(api.paths(c).length,n);assert.ok(api.paths(c).every(d=>/^M/i.test(d)));}
 assert.equal(api.paths("語").length,0);assert.match(read("assets/kanjivg/NOTICE.txt"),/Ulrich Apel/);assert.match(read("assets/kanjivg/NOTICE.txt"),/CC BY-SA 3.0/);
});
test("approximate stroke evaluation accepts variation and rejects reverse, wrong position and tiny marks",()=>{
 const ref=[{x:20,y:40},{x:50,y:40},{x:90,y:42}];
 assert.equal(api.assess([{x:21,y:39},{x:55,y:42},{x:89,y:43}],ref).ok,true);
 assert.equal(api.assess([...ref].reverse(),ref).ok,false);
 assert.equal(api.assess(ref.map(p=>({x:p.x,y:p.y+30})),ref).ok,false);
 assert.equal(api.assess([{x:20,y:40},{x:21,y:40}],ref).ok,false);
 assert.equal(api.assess([{x:20,y:40}],ref).ok,false);
 assert.equal(api.assess([{x:50,y:10},{x:50,y:90}],ref).ok,false);
});
test("incomplete or duplicate saves grant no XP; existing progress remains intact",()=>{
 const app=read("js/app.js"),start=app.indexOf("function markKanjiPracticed()"),end=app.indexOf("function nextKanji()",start),state={kanjiWriteStats:{"日":{count:2,last:"2026-12-01"}}};
 let xp=0;
 const ctx={state,writingSaved:false,writingStrokes:[[]],writingReferences:[[],[],[],[]],checkedWriting:()=>true,writingFeedback(){},strokeText:()=>({empty:"empty",incomplete:"incomplete",saved:"saved"}),writingData:()=>({char:"日"}),today:()=>"2026-12-07",addXP:n=>xp+=n,renderStrokeGuide(){},$:()=>({}),questText:()=>""};
 vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);ctx.markKanjiPracticed();assert.equal(xp,0);assert.equal(state.kanjiWriteStats["日"].count,2);
 ctx.writingStrokes=[[],[],[],[]];ctx.markKanjiPracticed();ctx.markKanjiPracticed();assert.equal(xp,3);assert.equal(state.kanjiWriteStats["日"].count,3);
});
test("stroke guide, scripts and licence work offline; manual mode remains explicit",()=>{
 const html=read("index.html"),sw=read("sw.js"),app=read("js/app.js");
 for(const id of ["writingStrokeGuide","writingTrace","writingMemory","writingAnimate","writingHint","writingCheck"])assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1);
 for(const name of ["n5-kanji-stroke-data","n5-kanji-stroke-data-2","n5-kanji-stroke-data-3","n5-kanji-stroke"]){assert.ok(html.indexOf('src="js/'+name+'.js"')<html.indexOf('src="js/app.js"'));assert.ok(sw.includes('"./js/'+name+'.js"'));}
 assert.match(app,/checkedWriting\(\)&&writingStrokes.length!==writingReferences.length/);assert.match(read("js/n5-kanji-stroke.js"),/manual practice only/);
});

test("automatic feedback distinguishes direction, length, start, end, shape and order",()=>{
 const horizontal=[{x:20,y:40},{x:50,y:40},{x:90,y:40}],vertical=[{x:50,y:10},{x:50,y:50},{x:50,y:90}];
 assert.equal(api.assess(horizontal,horizontal).reason,"accepted");
 assert.equal(api.assess([...horizontal].reverse(),horizontal).reason,"direction");
 assert.equal(api.assess([{x:20,y:40},{x:22,y:40}],horizontal).reason,"short");
 assert.equal(api.assess(horizontal.map(p=>({x:p.x,y:p.y+25})),horizontal).reason,"start");
 assert.equal(api.assess([{x:20,y:40},{x:50,y:40},{x:90,y:65}],horizontal).reason,"end");
 assert.equal(api.assess([{x:20,y:40},{x:55,y:75},{x:90,y:40}],horizontal).reason,"shape");
 assert.equal(api.assessNext(vertical,[horizontal,vertical],0).reason,"order");
 assert.equal(api.assessNext(vertical,[horizontal,vertical],1).ok,true);
 for(const lang of ["ru","en","ja"]){assert.ok(api.feedback(lang).direction);assert.ok(api.feedback(lang).accepted(1));}
});
test("rejected stroke is retained visibly without incrementing accepted strokes; UI includes live feedback",()=>{
 const app=read("js/app.js"),html=read("index.html"),css=read("css/n5-writing-studio.css");
 assert.match(app,/writingErrors\+\+;writingRejected=stroke;writingHint=true;redrawWriting\(\);writingFeedback\(""\);renderStrokeGuide\(\);return;/);
 assert.match(app,/writingStrokes.push\(stroke\);writingRejected=null/);
 assert.match(app,/assessNext\(normalized,writingReferences,writingStrokes.length,/);
 assert.match(html,/id="writingAssessmentText" role="status" aria-live="polite"/);
 assert.match(css,/data-status="error"/);
});
