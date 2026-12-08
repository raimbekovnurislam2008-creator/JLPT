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

test("old companion preferences migrate without losing accessory or timestamp",()=>{
 const p=api.normalize({accessory:"bell",updatedAt:7});
 assert.equal(p.accessory,"bell");assert.equal(p.updatedAt,7);assert.equal(p.name,"");assert.equal(p.palette,"sakura");assert.equal(p.habitat,"garden");
});
test("custom look is free, validates unlocks and persists through existing merge",()=>{
 const p={xp:500,streak:8,done:[1],companion:{accessory:"ribbon",updatedAt:10}};
 assert.equal(api.customize(p,{name:"  雪  ",palette:"snow",habitat:"fuji",accessory:"bell"},11),true);
 assert.equal(p.companion.name,"雪");assert.equal(p.companion.palette,"snow");assert.equal(p.companion.habitat,"fuji");
 assert.equal(p.companion.accessory,"bell");assert.equal(p.xp,500);assert.equal(p.streak,8);
 const before=JSON.stringify(p);
 assert.equal(api.customize(p,{accessory:"halo",name:"not saved"},12),false);assert.equal(JSON.stringify(p),before);
 assert.equal(api.select(p,"ribbon",13),true);assert.equal(p.companion.name,"雪");assert.equal(p.companion.habitat,"fuji");
 assert.equal(api.merge({accessory:"plain",updatedAt:1},p.companion).palette,"snow");
 assert.equal(api.normalize({palette:"../../bad",habitat:"bad",name:"x".repeat(30)}).name.length,24);
 assert.equal(api.normalize({palette:"../../bad",habitat:"bad"}).palette,"sakura");
 assert.equal(api.customize(p,{accessory:"plain",name:"",palette:"sakura",habitat:"garden"},14),true);
 assert.equal(p.xp,500);assert.equal(p.companion.name,"");
});
test("dedicated companion room is reachable from home and profile, with offline styling and Android back",()=>{
 const html=read("index.html"),ui=read("js/n5-kitsune-ui.js"),app=read("js/app.js"),sw=read("sw.js"),bridge=read("js/android-bridge.js");
 for(const id of ["page-kitsune","kitsuneRoomName","kitsuneRoomSave","kitsuneRoomReset","kitsuneRoomArt","n5KitsuneProfileOpen","kitsunePaletteChoices","kitsuneHabitatChoices"]){
  assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1,id);
 }
 assert.ok(html.includes('css/kitsune-room.css'));assert.ok(sw.includes('"./css/kitsune-room.css"'));
 assert.match(ui,/open\("home"\)/);assert.match(ui,/open\("profile"\)/);assert.match(ui,/api\.customize\(state,draft\)/);
 assert.match(app,/kitsune:"profile"/);assert.match(bridge,/page === "kitsune"/);
 assert.match(read("css/kitsune-room.css"),/prefers-reduced-motion/);
});

test("every companion outfit uses the approved transparent chibi base image offline",()=>{
 const base=fs.readFileSync(path.join(root,"assets/kitsune/chibi-base.webp"));
 const crypto=require("node:crypto");
 assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+base.length+"\0")).update(base).digest("hex"),"09c30d2d1a8d7cecd3061df11e32d733cc232013");
 assert.equal(base.toString("ascii",0,4),"RIFF");
 assert.equal(base.toString("ascii",8,12),"WEBP");
 for(const c of api.cosmetics){
  const svg=read("assets/kitsune/"+c.id+".svg");
  const payload=svg.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)"/)?.[1];
  assert.ok(payload,c.id);
  assert.deepEqual(Buffer.from(payload,"base64"),base,c.id);
  assert.doesNotMatch(svg,/(?:xlink:href|href)="https?:\/\//);
 }
 assert.ok(read("sw.js").includes('"./assets/kitsune/chibi-base.webp"'));
});

test("wardrobe independently unlocks layers, preserves previous state and rejects locked choices",()=>{
 const p={xp:500,done:[1],companion:{accessory:"bell",name:"雪",palette:"moon",habitat:"fuji",updatedAt:10}};
 assert.equal(api.normalize(p.companion).outfit,"none");
 assert.equal(api.customize(p,{outfit:"haori",effect:"moonfire",animation:"playful"},11),true);
 assert.equal(p.companion.accessory,"bell");assert.equal(p.companion.name,"雪");assert.equal(p.companion.habitat,"fuji");
 assert.equal(p.companion.outfit,"haori");assert.equal(p.companion.effect,"moonfire");
 const old=JSON.stringify(p);assert.equal(api.customize(p,{outfit:"celestial"},12),false);assert.equal(JSON.stringify(p),old);
 assert.equal(api.select(p,"ribbon",13),true);assert.equal(p.companion.outfit,"haori");assert.equal(p.xp,500);
 assert.equal(api.status({xp:0,companion:p.companion},"").look.effect,"none");
 assert.equal(api.merge({updatedAt:1},p.companion).outfit,"haori");
 assert.equal(api.normalize({effect:"../../bad"}).effect,"none");
});
test("all eight original layered cosmetics are packaged and cached; motion is optional",()=>{
 const sw=read("sw.js"),h=read("index.html"),css=read("css/n5-kitsune-wardrobe.css");
 for(const kind of ["outfit","effect"])for(const item of api.wardrobe[kind].filter(x=>x.id!=="none")){const f="assets/kitsune/"+kind+"-"+item.id+".svg";assert.match(read(f),/<svg /);assert.ok(sw.includes('"./'+f+'"'));assert.doesNotMatch(read(f),/<script|https?:\/\/(?!www\.w3\.org)/);}
 for(const id of ["kitsuneRoomArt","n5KitsuneArt","n5KitsuneHomeArt"])assert.match(h,new RegExp('data-avatar="'+id+'"'));
 assert.match(css,/prefers-reduced-motion/);assert.match(sw,/n5-kitsune-wardrobe\.css/);
});

test("room furniture is independently selected, validated, and migrated with old wardrobe",()=>{
 const p={xp:500,done:[1],companion:{accessory:"bell",outfit:"haori",effect:"moonfire",habitat:"fuji",updatedAt:10}};
 assert.equal(api.normalize(p.companion).mat,"none");
 assert.equal(api.customize(p,{mat:"tatami",plant:"bonsai",lamp:"stone",decor:"books",layout:"mirror"},11),true);
 assert.equal(p.companion.outfit,"haori");assert.equal(p.companion.habitat,"fuji");assert.equal(p.companion.plant,"bonsai");assert.equal(p.companion.layout,"mirror");assert.equal(p.xp,500);
 const old=JSON.stringify(p);assert.equal(api.customize(p,{plant:"sakura"},12),false);assert.equal(JSON.stringify(p),old);
 assert.equal(api.status({xp:0,companion:p.companion},"").look.plant,"none");
 assert.equal(api.merge({updatedAt:1},p.companion).decor,"books");
 assert.equal(api.normalize({lamp:"../../bad"}).lamp,"none");
 assert.equal(api.customize(p,{mat:"none",plant:"none",lamp:"none",decor:"none",layout:"normal"},13),true);assert.equal(p.companion.effect,"moonfire");
});
test("all twelve furniture assets are local, cached and have independent room slots",()=>{
 const sw=read("sw.js"),h=read("index.html"),css=read("css/n5-kitsune-furniture.css");
 for(const kind of ["mat","plant","lamp","decor"]){assert.match(h,new RegExp('id="kitsune-room-'+kind+'"'));for(const item of api.furniture[kind].filter(x=>x.id!=="none")){const f="assets/kitsune/room-"+kind+"-"+item.id+".svg";assert.match(read(f),/<svg /);assert.ok(sw.includes('"./'+f+'"'));assert.doesNotMatch(read(f),/<script|https?:\/\/(?!www\.w3\.org)/);}}
 assert.match(h,/id="kitsuneDraftUndo"/);assert.match(h,/id="kitsuneFurnitureReset"/);assert.match(css,/data-layout="mirror"/);assert.match(sw,/n5-kitsune-furniture\.css/);
});
