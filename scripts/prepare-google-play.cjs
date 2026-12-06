#!/usr/bin/env node
"use strict";
// Configure the Google Play build after Capacitor Android generation.
// This variant must not include the sideloading plugin or its permission.
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const appId="com.n5quest.app.beta";
const cfg=JSON.parse(fs.readFileSync(path.join(root,"capacitor.config.json"),"utf8"));
if(cfg.appId!==appId)throw Error("Unexpected appId; refusing to change published package identity.");
const vars=path.join(root,"android/variables.gradle");
if(!fs.existsSync(vars))throw Error("Generate and sync Android project before preparing Play build");
let gradle=fs.readFileSync(vars,"utf8");
for(const key of ["compileSdkVersion","targetSdkVersion"]){
 const rx=new RegExp("\\b"+key+"\\s*=\\s*\\d+");
 if(!rx.test(gradle))throw Error("Missing "+key);
 gradle=gradle.replace(rx,key+" = 36");
}
fs.writeFileSync(vars,gradle);
const htmlPath=path.join(root,"www/index.html");
let html=fs.readFileSync(htmlPath,"utf8");
const script='<script src="js/android-updater.js"></script>';
if(!html.includes(script))throw Error("Missing Android updater script");
html=html.replace(script,'<script>window.N5QUEST_PLAY_STORE=true;</script>\n'+script);
// Play Store manages installation: replace the Beta APK check with guidance.
html=html.replace(/<strong data-profile-i18n="updateChecking">[^<]*<\/strong>/,
 '<strong>Обновления через Google Play</strong>');
html=html.replace(/<p class="profile-web-update-note" data-profile-i18n="webUpdates">[^<]*<\/p>/,
 '<p class="profile-web-update-note">Обновления устанавливает Google Play. Включи автоматическое обновление приложения в Play Store.</p>');
fs.writeFileSync(htmlPath,html);
const jsPath=path.join(root,"www/js/android-updater.js");
let js=fs.readFileSync(jsPath,"utf8");
const marker='  "use strict";';
if(!js.includes(marker))throw Error("Unexpected updater script structure");
js=js.replace(marker,marker+'\n  if(window.N5QUEST_PLAY_STORE===true)return;');
fs.writeFileSync(jsPath,js);
const manifest=fs.readFileSync(path.join(root,"android/app/src/main/AndroidManifest.xml"),"utf8");
if(manifest.includes("REQUEST_INSTALL_PACKAGES")||manifest.includes("N5QuestUpdaterPlugin"))
 throw Error("Google Play must not include an APK installer or sideload permission");
console.log("Prepared Play bundle with target API 36 and Google Play-managed updates");
