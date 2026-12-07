"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
vm.runInNewContext(read("js/n5-kitsune.js"),{window});const api=window.n5QuestKitsune;
test("friendship is derived from earned XP at five thresholds, preserves previous progress",()=>{
 for(const [xp,level] of [[0,1],[149,1],[150,2],[499,2],[500,3],[1199,3],[1200,4],[2499,4],[2500,5],[9999,5]]){const p={xp,done:[1],reviewCards:{a:{dueAt:123}}};const before=JSON.stringify(p),s=api.status(p,"2026-12-07");assert.equal(s.level,level);assert.equal(s.unlocked.length,level);assert.equal(JSON.stringify(p),before);assert.ok(s.percent>=0&&s.percent<=100);}
 assert.equal(api.status({xp:2500},"").remaining,0);assert.equal(api.status({xp:Infinity},"").level,1);
});
test("accessories unlock by friendship; selection is free, persisted and mergeable",()=>{
 const p={xp:500,streak:5};assert.equal(api.select(p,"halo",1),false);assert.equal(api.select(p,"bell",2),true);assert.equal(p.xp,500);assert.equal(p.streak,5);assert.equal(api.status(p,"").active,"bell");
 assert.equal(api.select(p,"bell",3),false);assert.equal(api.merge(p.companion,{accessory:"ribbon",updatedAt:4}).accessory,"ribbon");
 assert.equal(api.status({xp:0,companion:p.companion},"").active,"plain");
 assert.equal(api.normalize({accessory:"../bad"}).accessory,"plain");
});
test("daily reactions depend on real daily XP and do not penalize absence",()=>{
 const d="2026-12-07";assert.equal(api.status({dailyDate:d,dailyXP:20},d).mood,"celebrate");assert.equal(api.status({dailyDate:d,dailyXP:5},d).mood,"encourage");assert.equal(api.status({dailyDate:"2026-12-06",dailyXP:40},d).mood,"welcome");
});
test("all five original vector assets are packaged offline; UI and merge are wired",()=>{
 const sw=read("sw.js"),html=read("index.html"),cloud=read("js/cloud-sync.js");
 for(const c of api.cosmetics){const f="assets/kitsune/"+c.id+".svg";assert.match(read(f),/<svg /);assert.ok(sw.includes('"./'+f+'"'));}
 for(const id of ["n5KitsunePanel","n5KitsuneHomeArt","n5KitsuneOpen","n5KitsuneChoices"])assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1);
 assert.ok(sw.includes('"./js/n5-kitsune.js"'));assert.ok(sw.includes('"./js/n5-kitsune-ui.js"'));assert.match(cloud,/merged.companion/);
});
