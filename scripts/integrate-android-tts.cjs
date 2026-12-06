#!/usr/bin/env node
"use strict";
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const mainRoot=path.join(root,"android/app/src/main");
const javaRoot=path.join(mainRoot,"java");
const mains=[];
function walk(directory){
 if(!fs.existsSync(directory))return;
 for(const item of fs.readdirSync(directory,{withFileTypes:true})){
  const full=path.join(directory,item.name);
  if(item.isDirectory())walk(full);
  else if(item.name==="MainActivity.java")mains.push(full);
 }
}
walk(javaRoot);
if(mains.length!==1)throw Error("Generate the Capacitor Android project first. Expected one MainActivity.java");
const mainPath=mains[0];
let main=fs.readFileSync(mainPath,"utf8");
const pkg=/^package\s+([\w.]+)\s*;/m.exec(main);
if(!pkg)throw Error("Missing Java package");
if(!main.includes("registerPlugin(N5QuestTTSPlugin.class)")){
 if(/void\s+onCreate\s*\(/.test(main)){
  const before=/^(\s*)super\.onCreate\(savedInstanceState\);/m;
  if(!before.test(main))throw Error("Unexpected MainActivity lifecycle: review before editing");
  main=main.replace(before,(_,indent)=>indent+"registerPlugin(N5QuestTTSPlugin.class);\n"+indent+"super.onCreate(savedInstanceState);");
 }else{
  const anchor="public class MainActivity extends BridgeActivity {";
  if(!main.includes(anchor))throw Error("Unexpected MainActivity declaration");
  main=main.replace(anchor,anchor+
   "\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n"+
   "        registerPlugin(N5QuestTTSPlugin.class);\n"+
   "        super.onCreate(savedInstanceState);\n    }\n");
 }
 fs.writeFileSync(mainPath,main);
}
const source=fs.readFileSync(path.join(root,"native/android/N5QuestTTSPlugin.java"),"utf8");
if(!source.includes("package __N5_PACKAGE__;"))throw Error("TTS source package placeholder missing");
const dest=path.join(path.dirname(mainPath),"N5QuestTTSPlugin.java");
fs.writeFileSync(dest,source.replace("package __N5_PACKAGE__;","package "+pkg[1]+";"));
const manifestPath=path.join(mainRoot,"AndroidManifest.xml");
let manifest=fs.readFileSync(manifestPath,"utf8");
// Android 11+ package visibility: only declare the TTS service intent, no broad package access.
if(!manifest.includes('android.intent.action.TTS_SERVICE')){
 const intent='\n        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>\n';
 if(manifest.includes("</queries>"))manifest=manifest.replace("</queries>",intent+"    </queries>");
 else {
  const start=/(<manifest\b[^>]*>)/;
  if(!start.test(manifest))throw Error("Unexpected manifest format");
  manifest=manifest.replace(start,"$1\n    <queries>"+intent+"    </queries>");
 }
 fs.writeFileSync(manifestPath,manifest);
}
console.log("N5 Quest native Japanese TTS installed for "+pkg[1]);
