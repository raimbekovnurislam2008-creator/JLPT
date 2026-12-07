"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
test("Sazanami is Japanese-only, locally served and included in the offline shell",()=>{
 const css=read("www/css/n5-japanese-font.css"),html=read("www/index.html"),sw=read("www/sw.js");
 assert.match(css,/@font-face/);assert.match(css,/unicode-range:U\+2E80/);assert.match(css,/U\+4E00-9FFF/);
 assert.match(css,/font-display:swap/);assert.match(css,/N5 Sazanami Japanese","Manrope"/);
 assert.match(html,/href="css\/n5-japanese-font.css"/);assert.match(sw,/assets\/fonts\/sazanami-mincho.ttf/);assert.match(sw,/SAZANAMI-LICENSE.txt/);
 assert.match(read("scripts/prepare-extra-audio.py"),/prepare-japanese-font\.py/);
});
test("production font has verified source provenance, matching digest and original licence notices",()=>{
 const font=path.join(root,"www/assets/fonts/sazanami-mincho.ttf"),notice=path.join(root,"www/assets/fonts/SAZANAMI-LICENSE.txt");
 if(!process.env.N5_REQUIRE_EXTRA_AUDIO&&!fs.existsSync(font))return;
 const p=JSON.parse(read("www/assets/fonts/SAZANAMI-PROVENANCE.json"));
 const hash=crypto.createHash("sha256").update(fs.readFileSync(font)).digest("hex");
 assert.equal(p.archiveSHA256,"3467ce2f70a9a3fbbf8d4d97355a2f334a6351baa6722251403637a8cbebf6b7");
 assert.equal(p.fontSHA256,hash);assert.equal(p.family,"Sazanami Mincho");assert.equal(p.style,"Regular");assert.equal(p.version,"001.000");
 assert.equal(p.exactUploadedBytes,hash===p.uploadedSHA256);
 assert.ok(fs.statSync(notice).size>100);
});
