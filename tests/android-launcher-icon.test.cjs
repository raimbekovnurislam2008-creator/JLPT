"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path"),crypto=require("node:crypto");
const {artwork,installLauncher,expected}=require("../scripts/integrate-android-icon.cjs");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
test("user-selected kitsune launcher replaces both Android manifest icons and retains app identity",()=>{
 const main=fs.mkdtempSync(path.join(os.tmpdir(),"n5-launcher-"));
 try{
  const manifest=path.join(main,"AndroidManifest.xml");
  fs.writeFileSync(manifest,'<manifest package="com.n5quest.app.beta"><application android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher_round" android:label="@string/app_name"><activity android:name=".MainActivity"/></application></manifest>');
  installLauncher(main);const first=fs.readFileSync(manifest,"utf8");installLauncher(main);assert.equal(fs.readFileSync(manifest,"utf8"),first);
  assert.match(first,/android:icon="@mipmap\/n5_quest_launcher"/);assert.match(first,/android:roundIcon="@mipmap\/n5_quest_launcher"/);assert.doesNotMatch(first,/@mipmap\/ic_launcher/);assert.match(first,/com\.n5quest\.app\.beta/);assert.match(first,/android:label="@string\/app_name"/);
  const res=path.join(main,"res");
  for(const name of ["drawable-nodpi/n5_quest_launcher_art.webp","mipmap-nodpi/n5_quest_launcher.webp"]){const bytes=fs.readFileSync(path.join(res,name));assert.deepEqual(bytes,artwork());assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"),expected);}
  assert.match(fs.readFileSync(path.join(res,"mipmap-anydpi-v26/n5_quest_launcher.xml"),"utf8"),/<adaptive-icon/);
  assert.match(fs.readFileSync(path.join(res,"drawable/n5_quest_launcher_foreground.xml"),"utf8"),/android:inset="15%"/);
 }finally{fs.rmSync(main,{recursive:true,force:true});}
});
test("all Android packaging workflows install the custom launcher after Capacitor generation",()=>{
 for(const file of ["android-debug.yml","android-beta-release.yml","google-play-aab.yml"]){const w=read(".github/workflows/"+file);const a=w.indexOf("npx cap add android"),b=w.indexOf("node scripts/integrate-android-icon.cjs");assert.ok(a>=0&&b>a,file);}
 for(const file of ["android-prepare.ps1","android-build-debug.ps1"])assert.ok(read("scripts/"+file).includes("scripts/integrate-android-icon.cjs"),file);
});
