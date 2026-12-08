"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={},storage=new Map(),localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)};
for(const f of ["n5-customization-studio","n5-kanji-stroke"])vm.runInNewContext(read("js/"+f+".js"),{window,localStorage});
const api=window.n5QuestStudio;
test("preferences validate values, persist and reset without touching learning progress",()=>{assert.equal(api.normalize({palette:"invalid",size:1000,strict:"invalid"}).palette,"classic");assert.equal(api.set({palette:"matcha",size:32,strict:"hard",newLimit:35}),true);assert.equal(api.current().size,32);assert.equal(api.newLimit(),35);assert.equal(JSON.parse(storage.get("n5quest-studio-v1")).palette,"matcha");assert.equal(storage.has("n5quest"),false);api.reset();assert.equal(api.current().strict,"normal");assert.equal(api.newLimit(),null);});
test("difficulty changes real assessment thresholds",()=>{const stroke=window.n5QuestStroke,ref=[{x:20,y:40},{x:90,y:40}],shift=ref.map(p=>({x:p.x,y:p.y+14}));assert.equal(stroke.assess(shift,ref,"easy").ok,true);assert.equal(stroke.assess(shift,ref,"hard").ok,false);});
function lum(h){const a=h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
test("all palette text and button pairs satisfy 4.5:1 contrast",()=>{for(const [name,p] of Object.entries(api.palettes))for(const [bg,ink,muted,edge,action,onAction,soft] of p)for(const [a,b] of [[bg,ink],[bg,muted],[action,onAction],[soft,ink]]){const r=(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);assert.ok(r>=4.5,name+" "+a+" "+b+" "+r);}});
test("studio is loaded locally and connected to writing and daily review",()=>{assert.match(read("index.html"),/id="n5StudioSettings"/);assert.match(read("sw.js"),/n5-customization-studio\.js/);assert.match(read("js/app.js"),/n5QuestStudio\?\.current\(\)\.strict/);assert.match(read("js/n5-intensive.js"),/p.enabled\?p.newLimit:window.n5QuestStudio/);});

test("main application JavaScript parses as a complete script",()=>{new vm.Script(read("js/app.js"));});
