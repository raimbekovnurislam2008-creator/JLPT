#!/usr/bin/env node
"use strict";
// N5 Quest security guard: deterministic source checks, not an antivirus.
// No network access and no secrets are printed to CI logs.
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const errors=[];
const allowedExtensions=new Set([".html",".js",".cjs",".json",".webmanifest",".css",".svg",".xml",".java",".md",".yml",".yaml",".sql",".txt",".ps1",".sh",".properties",".gradle",".webp",".png",".jpg",".jpeg",".ico",".woff",".woff2",".ttf",".otf",".mp3",".wav",".ogg",".gif",".pdf"]);
const blockedExtensions=new Set([".exe",".dll",".so",".dylib",".scr",".bat",".cmd",".vbs",".msi",".jar",".apk",".aab",".jks",".keystore",".p12",".pfx",".pem",".key"]);
const checkedDirs=["www","native","scripts"];
const ignoredDirs=new Set([".git","node_modules","android","build","dist",".gradle"]);
const files=[];
function walk(dir){
 if(!fs.existsSync(dir))return;
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(entry.isSymbolicLink()){errors.push("Symlink in distributed source: "+path.relative(root,path.join(dir,entry.name)));continue;}
  if(entry.isDirectory()){
   if(!ignoredDirs.has(entry.name))walk(path.join(dir,entry.name));
  }else if(entry.isFile())files.push(path.join(dir,entry.name));
 }
}
for(const folder of checkedDirs)walk(path.join(root,folder));
const publishedFiles=files.filter(file=>file.startsWith(path.join(root,"www")+path.sep));
for(const file of files){
 const rel=path.relative(root,file).replace(/\\/g,"/");
 const ext=path.extname(file).toLowerCase();
 if(blockedExtensions.has(ext))errors.push("Executable/private signing material in app sources: "+rel);
 else if(!allowedExtensions.has(ext)&&rel!=="scripts/prepare-extra-audio.py"&&rel!=="scripts/prepare-japanese-font.py"&&rel!=="scripts/prepare-writing-data.py")errors.push("Review unexpected file type: "+rel);
 if(![".html",".js",".cjs",".json",".webmanifest",".svg",".xml",".java",".md",".css",".ps1",".sh",".sql",".txt",".py"].includes(ext))continue;
 const contents=fs.readFileSync(file,"utf8");
 if(/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/.test(contents))
   errors.push("Private key material present: "+rel);
 if(/\b(?:sb_secret_[A-Za-z0-9_-]{12,}|(?:service_role|SUPABASE_SERVICE_ROLE_KEY)\s*[:=]\s*['"]?(?:eyJ[A-Za-z0-9_-]{20,}|sb_secret_))/i.test(contents)
    && !/test|security-check/.test(rel))
   errors.push("Possible privileged credential in source: "+rel);
 if(rel.startsWith("www/")&&/\b(?:eval\s*\(|new\s+Function\s*\(|document\.write\s*\()/i.test(contents))
   errors.push("Unsafe dynamic JS code execution in published website: "+rel);
 if(rel.startsWith("www/")&&/https?:\/\/[^\s"'<>]+\.exe\b/i.test(contents))
   errors.push("Suspicious executable download URL: "+rel);
}
// Contract checks for security-critical hooks; do not treat a visible publishable key as secret.
const html=fs.readFileSync(path.join(root,"www/index.html"),"utf8");
const sync=fs.readFileSync(path.join(root,"www/js/cloud-sync.js"),"utf8");
const updater=fs.readFileSync(path.join(root,"www/js/android-updater.js"),"utf8");
if(!html.includes('src="js/cloud-sync.js"'))errors.push("Cloud sync script disconnected");
if(!sync.includes('n5_user_data')||!sync.includes('.eq("user_id",') && !sync.includes(".eq('user_id',"))
  errors.push("Missing user ownership filter in cloud progress sync");
if(!updater.includes("sha256")||!updater.includes("android-beta-"))errors.push("APK update checksum/release policy missing");
if(!publishedFiles.length)errors.push("No published web files found");
console.log("Security source checks: examined "+files.length+" files, "+publishedFiles.length+" web assets");
if(errors.length){for(const err of errors)console.error("SECURITY:",err);process.exitCode=1}
else console.log("Source safety checks passed. Malware signatures are scanned separately by ClamAV.");
