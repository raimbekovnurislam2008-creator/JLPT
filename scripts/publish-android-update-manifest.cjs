#!/usr/bin/env node
"use strict";
// Publish a SHA-256 pinned manifest after the signed GitHub Release exists.
// Called by the signed release workflow only, never from a user's browser.
const fs=require("node:fs");
const crypto=require("node:crypto");
const repo=process.env.GITHUB_REPOSITORY;
const tag=process.env.N5_RELEASE_TAG||process.env.GITHUB_REF_NAME;
const token=process.env.GH_TOKEN;
const branch="stage-6-android-mvp";
const target="www/android-update-manifest.json";
const apk="dist/n5-quest-android.apk";
if(!repo||!/^[-\w]+\/[-\w.]+$/.test(repo)||!/^android-beta-(\d{4,})$/.test(tag)||!token)throw Error("Missing verified release environment");
const versionCode=Number(tag.slice("android-beta-".length));
if(!Number.isSafeInteger(versionCode)||versionCode<10001)throw Error("Invalid version code");
if(!fs.existsSync(apk))throw Error("Signed APK missing");
const sha256=crypto.createHash("sha256").update(fs.readFileSync(apk)).digest("hex");
const manifest={
 versionCode,tag_name:tag,
 html_url:`https://github.com/${repo}/releases/tag/${tag}`,
 downloadUrl:`https://github.com/${repo}/releases/download/${tag}/n5-quest-android.apk`,
 sha256
};
const base=`https://api.github.com/repos/${repo}/contents/${target}`;
const headers={
 "Accept":"application/vnd.github+json",
 "Authorization":"Bearer "+token,
 "X-GitHub-Api-Version":"2022-11-28",
 "User-Agent":"n5quest-signed-release-workflow"
};
(async()=>{
 const url=base+"?ref="+encodeURIComponent(branch);
 const current=await fetch(url,{headers});
 if(!current.ok&&current.status!==404)throw Error("Cannot read update manifest: HTTP "+current.status);
 const prior=current.ok?await current.json():null;
 if(prior){
  const parsed=JSON.parse(Buffer.from(prior.content.replace(/\s/g,""),"base64").toString("utf8"));
  if(Number(parsed.versionCode)>versionCode) {
    console.log("A newer update manifest already exists, not overwriting it.");
    return;
  }
 }
 const result=await fetch(base,{
  method:"PUT",headers:{...headers,"Content-Type":"application/json"},
  body:JSON.stringify({
   message:"Publish verified Android update manifest "+tag,
   branch,
   content:Buffer.from(JSON.stringify(manifest,null,2)+"\n").toString("base64"),
   ...(prior?.sha?{sha:prior.sha}:{})
  })
 });
 if(!result.ok)throw Error("Cannot publish update manifest: HTTP "+result.status);
 console.log("Published signed-release metadata for "+tag+" (SHA-256 verified).");
})().catch(error=>{console.error(error.message);process.exitCode=1});
