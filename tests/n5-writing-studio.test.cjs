"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),cp=require("node:child_process");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
for(const f of ["n5-writing-stroke-data","n5-writing-kanji-extra","n5-writing-studio","n5-kanji-stroke"])vm.runInNewContext(read("js/"+f+".js"),{window});
test("both 46-character kana banks have real ordered stroke data, separate from kanji",()=>{
 const api=window.n5QuestWritingStudio,stroke=window.n5QuestStroke;
 for(const script of ["hiragana","katakana"]){const bank=api.bank(script,[]);assert.equal(bank.length,46);assert.equal(new Set(bank.map(k=>k[0])).size,46);for(const k of bank)assert.ok(stroke.paths(k[0]).length>0,k[0]);}
 assert.equal(stroke.paths("あ").length,3);assert.equal(stroke.paths("ア").length,2);assert.equal(stroke.paths("ん").length,1);
});
test("packaged stroke paths cover every actual curriculum kanji",()=>{
 if(!process.env.N5_REQUIRE_EXTRA_AUDIO)return;
 const banks=JSON.parse(cp.execFileSync(process.execPath,["scripts/collect-audio-targets.cjs"],{cwd:path.join(root,".."),encoding:"utf8"}));
 assert.ok(banks.kanji.length>=120);
 for(const k of banks.kanji)assert.ok(window.n5QuestStroke.paths(k.word).length,k.word);
});
test("writing studio removes redundant controls and caches all local assets",()=>{
 const html=read("index.html"),sw=read("sw.js"),app=read("js/app.js");
 for(const id of ["writingExample","writingStrokeMarkers","writingCharacterSelect","writingUndo","writingClear"])assert.ok(html.includes('id="'+id+'"'));
 assert.doesNotMatch(html,/id="writingCheckedJump"/);assert.doesNotMatch(html,/onclick="toggleKanjiModel\(\)"/);
 assert.match(app,/writingMode!=="memory"/);assert.match(app,/writingBank\(\)\.length/);
 for(const f of ["js/n5-writing-stroke-data.js","js/n5-writing-kanji-extra.js","js/n5-writing-studio.js","css/n5-writing-studio.css"])assert.ok(sw.includes('"./'+f+'"'));
});

test("memory mode hides the exemplar until explicitly requested or completed, and kana readings differ from their glyph",()=>{
 const api=window.n5QuestWritingStudio;
 assert.equal(api.exampleVisible("memory",false,false),false);
 assert.equal(api.exampleVisible("memory",true,false),true);
 assert.equal(api.exampleVisible("memory",false,true),true);
 assert.equal(api.exampleVisible("trace",false,false),true);
 assert.equal(api.bank("hiragana",[])[0][2],"a");
 assert.equal(api.bank("katakana",[])[45][2],"n");
 assert.match(read("js/app.js"),/check\.onclick=writingSaved\?nextKanji:markKanjiPracticed/);
});
