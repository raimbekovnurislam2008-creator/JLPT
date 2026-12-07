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
test("production font has the exact approved SHA256 and original licence notices",()=>{
 const font=path.join(root,"www/assets/fonts/sazanami-mincho.ttf"),notice=path.join(root,"www/assets/fonts/SAZANAMI-LICENSE.txt");
 if(!process.env.N5_REQUIRE_EXTRA_AUDIO&&!fs.existsSync(font))return;
 assert.equal(crypto.createHash("sha256").update(fs.readFileSync(font)).digest("hex"),"8dca19c6a6d2a3c8c3e13fe604de05ce1ad2ddab9bb7f4318ba0c796d83d4257");
 assert.ok(fs.statSync(notice).size>100);
});
