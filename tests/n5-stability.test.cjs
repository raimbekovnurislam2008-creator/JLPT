"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),app=read("js/app.js");
test("meaning bank generation terminates on short, duplicate and stride-aligned lists",()=>{
 const ctx={};vm.createContext(ctx);vm.runInContext(app.slice(app.indexOf("function makeMeaningQuestions("),app.indexOf("questions.vocab=questions.vocab.concat")),ctx);
 assert.equal(ctx.makeMeaningQuestions([["a","a","same"],["b","b","same"]]).length,0);
 const items=Array.from({length:7},(_,i)=>["w"+i,"r"+i,"m"+i]);
 const bank=ctx.makeMeaningQuestions(items);assert.equal(bank.length,7);
 for(const q of bank){assert.equal(new Set(q[2]).size,4);assert.equal(q[2][q[3]],q[1]);}
});
test("localization indexes vocabulary once and preserves unique answer options",()=>{
 let calls=0;
 const ctx={currentLang:()=>"en",reviewWords:()=>{calls++;return [{jp:"a",ru:"one"},{jp:"b",ru:"two"},{jp:"c",ru:"three"},{jp:"d",ru:"four"}]},localizedMeaning:jp=>jp==="a"||jp==="b"?"same":jp,window:{},allKanjiForWriting:[],stage4KanjiHints:{}};
 vm.createContext(ctx);vm.runInContext(app.slice(app.indexOf("function localizeQuizBank("),app.indexOf("function startQuiz(")),ctx);
 const q=["prompt","one",["one","two","three","four"],0,"why"];
 const result=ctx.localizeQuizBank(Array(100).fill(q),"vocab");
 assert.equal(calls,1);assert.equal(result.length,100);assert.deepEqual(Array.from(result[0][2]),q[2]);assert.equal(q[1],"one");
 const jp=["日本語","a",["a","b","c","d"],0,"why",null,{kind:"context"}];assert.deepEqual(Array.from(ctx.localizeQuizBank([jp],"vocab")[0][2]),jp[2]);
});
test("storage denial warns without crashing the learning flow or mutating progress",()=>{
 const warning={},state={xp:12,done:[1]};let renders=0,failed=true;
 const ctx={state,localStorage:{getItem:()=>"null",setItem(){if(failed)throw Error("quota");}},renderStats(){renders++;},window:{},document:{querySelector:()=>warning},currentLang:()=>"ru",console:{warn(){}}};
 vm.createContext(ctx);vm.runInContext(app.slice(app.indexOf("function load()"),app.indexOf("function defaults()")),ctx);
 assert.equal(Object.keys(ctx.load()).length,0);assert.equal(ctx.save(),false);assert.equal(warning.hidden,false);assert.match(warning.textContent,/Не удалось/);assert.equal(state.xp,12);
 failed=false;assert.equal(ctx.save(),true);assert.equal(warning.hidden,true);assert.equal(renders,2);
 assert.match(app,/addXP\(5,"Правильный ответ",false\)/);
});
test("offline worker serves only current cache and falls back for app navigation; ignores POST and foreign origins",async()=>{
 const handlers={},matched=[],shell={body:"app shell"};
 const cache={match:async req=>{matched.push(typeof req==="string"?req:req.url);return req==="https://example.test/JLPT/index.html"?shell:undefined;},addAll:async()=>{}};
 const ctx={URL,self:{location:{origin:"https://example.test"},registration:{scope:"https://example.test/JLPT/"},addEventListener:(name,fn)=>handlers[name]=fn},caches:{open:async name=>{assert.equal(name,"n5quest-v100");return cache;},keys:async()=>[]},fetch:async()=>{throw Error("offline");}};
 vm.runInNewContext(read("sw.js"),ctx);
 function request(url,method="GET",mode="navigate"){let p;handlers.fetch({request:{url,method,mode},respondWith:x=>p=x});return p;}
 assert.equal(request("https://example.test/JLPT/","POST"),undefined);assert.equal(request("https://other.test/"),undefined);
 assert.equal(await request("https://example.test/JLPT/?lang=ru"),shell);
 await assert.rejects(request("https://example.test/JLPT/api"),/offline/);
 assert.ok(matched.includes("https://example.test/JLPT/index.html"));
});
test("every local HTML script and stylesheet has an offline cache entry and exists",()=>{
 const html=read("index.html"),sw=read("sw.js");
 for(const m of html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)){
  assert.ok(fs.existsSync(path.join(root,m[1])),m[1]);assert.ok(sw.includes('"./'+m[1]+'"'),m[1]);
 }
 assert.match(html,/id="localSaveWarning"/);
});
