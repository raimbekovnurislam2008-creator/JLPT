"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8"),window={};
for(const f of ["n5-sakura-shop","n5-kitsune","n5-kitsune-chibi"])vm.runInNewContext(read("js/"+f+".js"),{window});const api=window.n5QuestKitsuneChibi,model=window.n5QuestKitsune;
test("all 150 whole-character variants exactly match existing IDs; no new saved seat field",()=>{
 const keys=new Set();assert.deepEqual(Array.from(api.outfits),Array.from(model.wardrobe.outfit,x=>x.id));assert.deepEqual(Array.from(api.rows),Array.from(model.cosmetics,x=>x.id));assert.deepEqual(Array.from(api.columns),Array.from(model.furniture.mat,x=>x.id));
 for(const outfit of api.outfits)for(const accessory of api.rows)for(const mat of api.columns){const s=api.select({outfit,accessory,mat});keys.add(s.key);assert.equal(s.row,api.rows.indexOf(accessory));assert.equal(s.col,api.columns.indexOf(mat));assert.equal(s.position,s.col*25+"% "+s.row*25+"%");assert.equal(s.src,"assets/kitsune/chibi-v3/"+outfit+".webp");}
 assert.equal(keys.size,150);assert.equal(api.select({outfit:"../bad",accessory:"bad",mat:"bad"}).key,"none-plain-none");
});
test("complete checked atlas pack is required and every asset is offline cached",()=>{
 const dir=path.join(root,"assets/kitsune/chibi-v3"),m=JSON.parse(fs.readFileSync(path.join(dir,"manifest.json"),"utf8")),sw=read("sw.js");assert.equal(m.version,3);assert.equal(m.cellSize,256);assert.deepEqual(m.rows,Array.from(api.rows));assert.deepEqual(m.columns,Array.from(api.columns));
 for(const k of api.outfits){assert.equal(m.files[k],k+".webp");const b=fs.readFileSync(path.join(dir,m.files[k]));assert.equal(b.toString("ascii",0,4),"RIFF");assert.equal(b.toString("ascii",8,12),"WEBP");assert.equal(crypto.createHash("sha256").update(b).digest("hex"),m.sha256[k]);assert.ok(sw.includes('"./assets/kitsune/chibi-v3/'+k+'.webp"'));}
 assert.match(sw,/chibi-v3\/manifest\.json/);assert.match(read("index.html"),/n5-kitsune-chibi\.js/);
});
test("old equipment and purchases remain valid with the new visual system",()=>{
 const p={xp:2500,companion:{outfit:"haori",accessory:"bell",mat:"cloud",habitat:"moon",roomPositions:{mat:{x:.01,y:.02}},updatedAt:1}};assert.equal(api.select(model.normalize(p.companion)).key,"haori-bell-cloud");assert.equal(model.customize(p,{outfit:"indigo"},2),false);assert.equal(window.n5QuestSakuraShop.buy(p,"indigo",3),true);assert.equal(model.customize(p,{outfit:"indigo"},4),true);assert.equal(api.select(model.normalize(p.companion)).key,"indigo-bell-cloud");assert.equal(p.companion.habitat,"moon");assert.equal(p.companion.roomPositions.mat.x,.01);
});
