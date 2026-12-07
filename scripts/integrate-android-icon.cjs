/* Install the user-selected kitsune artwork as the real Android launcher icon.
 * Called after Capacitor generates Android, so its default icon cannot win.
 * Keep package identity and application data unchanged.
 */
"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,"..");
const expected="1d12a3648491db7b9860f064a31f723d10296bd1ca662c2a99cae0f2eeed82d2";
function artwork(){
 const encoded=fs.readFileSync(path.join(root,"native/android/n5-launcher.webp.b64.txt"),"utf8");
 const b=Buffer.from(encoded.replace(/\s/g,""),"base64");
 if(b.length!==4408||b.toString("ascii",0,4)!=="RIFF"||b.toString("ascii",8,12)!=="WEBP"||crypto.createHash("sha256").update(b).digest("hex")!==expected)throw Error("Launcher image integrity check failed");
 return b;
}
function installLauncher(main=path.join(root,"android/app/src/main")){
 const manifestPath=path.join(main,"AndroidManifest.xml");
 const original=fs.readFileSync(manifestPath,"utf8");
 const b=artwork(),res=path.join(main,"res");
 function put(file,data){const dest=path.join(res,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
 put("drawable-nodpi/n5_quest_launcher_art.webp",b);
 put("mipmap-nodpi/n5_quest_launcher.webp",b);
 put("drawable/n5_quest_launcher_foreground.xml", '<?xml version="1.0" encoding="utf-8"?>\n<inset xmlns:android="http://schemas.android.com/apk/res/android" android:drawable="@drawable/n5_quest_launcher_art" android:inset="15%" />\n');
 put("mipmap-anydpi-v26/n5_quest_launcher.xml",'<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@android:color/white" />\n    <foreground android:drawable="@drawable/n5_quest_launcher_foreground" />\n</adaptive-icon>\n');
 let found=false;
 const manifest=original.replace(/<application\b[^>]*>/,tag=>{
  found=true;
  tag=tag.replace(/\s+android:(?:icon|roundIcon)\s*=\s*(?:"[^"]*"|'[^']*')/g,"");
  return tag.replace(/>$/,'\n        android:icon="@mipmap/n5_quest_launcher"\n        android:roundIcon="@mipmap/n5_quest_launcher">');
 });
 if(!found)throw Error("Missing Android application tag");
 fs.writeFileSync(manifestPath,manifest);
 console.log("Installed verified kitsune launcher icon for legacy and adaptive Android launchers.");
}
module.exports={artwork,installLauncher,expected};
if(require.main===module)installLauncher();
