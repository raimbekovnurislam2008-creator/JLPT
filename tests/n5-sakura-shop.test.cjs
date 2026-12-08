"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
for(const f of ["n5-sakura-shop","n5-kitsune","n5-profile-studio"])vm.runInNewContext(read("js/"+f+".js"),{window});
const api=window.n5QuestSakuraShop;
test("coins derived from progress, idempotent achievements and no saved-balance trust",()=>{
 const p={xp:500,done:[1,1,2,3,4,5],sakuraShop:{balance:999999},challenges:{earned:{daily:true}}};
 assert.equal(api.status(p).earned,110);assert.equal(api.status(p).earned,110);assert.equal(api.status(p).balance,110);
 assert.equal(api.buy(p,"indigo",10),true);assert.equal(api.buy(p,"indigo",11),false);assert.equal(api.status(p).balance,75);assert.equal(p.xp,500);assert.equal(api.buy({xp:0},"indigo",10),false);
});
test("simultaneous purchases converge, no double spending, pending request can be cancelled",()=>{
 const a={xp:500},b={xp:500};assert.equal(api.buy(a,"indigo",10),true);assert.equal(api.buy(b,"fireflies",11),true);
 const p={xp:500,sakuraShop:api.merge(a.sakuraShop,b.sakuraShop)};assert.equal(api.status(p).balance,15);assert.deepEqual(Array.from(api.status(p).owned),["indigo"]);assert.deepEqual(Array.from(api.status(p).pending),["fireflies"]);
 assert.equal(JSON.stringify(api.merge(a.sakuraShop,b.sakuraShop)),JSON.stringify(api.merge(b.sakuraShop,a.sakuraShop)));
 assert.equal(api.cancelPending(p,"fireflies",20),true);assert.equal(api.status(p).pending.length,0);assert.equal(api.status({xp:1000,sakuraShop:api.merge(p.sakuraShop,b.sakuraShop)}).owned.length,1);
 assert.equal(api.status({xp:1000,sakuraShop:api.merge(a.sakuraShop,b.sakuraShop)}).owned.length,2);
 assert.equal(api.status({xp:500,sakuraShop:api.merge(a.sakuraShop,a.sakuraShop)}).spent,35);
});
test("shop exclusives require owned item; XP rewards remain available",()=>{
 const p={xp:500};const k=window.n5QuestKitsune,pr=window.n5QuestProfileStudio;
 assert.equal(k.customize(p,{outfit:"indigo"},1),false);assert.equal(k.customize(p,{outfit:"haori"},1),true);
 assert.equal(api.buy(p,"indigo",2),true);assert.equal(k.customize(p,{outfit:"indigo"},3),true);assert.equal(k.status(p,"").look.outfit,"indigo");
 assert.equal(pr.update(p,{frame:"jade"},4),false);assert.equal(pr.update(p,{frame:"moon"},4),true);
 const b={xp:1000};assert.equal(api.buy(b,"jade",1),true);assert.equal(pr.update(b,{frame:"jade"},2),true);assert.equal(pr.active(b).frame,"jade");
});
test("catalog assets are offline, cloud merge and profile shop are wired",()=>{
 assert.equal(api.catalog.length,9);const sw=read("sw.js"),h=read("index.html");
 for(const i of api.catalog.filter(i=>i.asset)){const f="assets/kitsune/"+i.asset+".svg";assert.match(read(f),/<svg /);assert.ok(sw.includes('"./'+f+'"'));}
 assert.match(h,/id="n5SakuraShop"/);assert.match(sw,/n5-sakura-shop-ui\.js/);assert.match(read("js/cloud-sync.js"),/merged.sakuraShop=window.n5QuestSakuraShop/);
 for(const f of ["n5-sakura-shop","n5-sakura-shop-ui","n5-kitsune","n5-kitsune-ui","n5-profile-studio","n5-profile-studio-ui","cloud-sync"])new vm.Script(read("js/"+f+".js"));
});
