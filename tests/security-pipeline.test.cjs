"use strict";
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");

test("security workflow checks every app push, PR, manual run and release tag",()=>{
 const yml=read(".github/workflows/security-scan.yml");
 for(const token of ["stage-6-android-mvp","main","pull_request:","workflow_dispatch:","android-beta-*","cron:","npm audit --omit=dev --audit-level=high","npm test","scripts/security-check.cjs","clamscan","freshclam"])
  assert.ok(yml.includes(token),"Security pipeline missing "+token);
});
test("Android Beta publication is gated by vulnerability and APK malware scan",()=>{
 const yml=read(".github/workflows/android-beta-release.yml");
 const gate=yml.indexOf("npm audit --omit=dev --audit-level=high");
 const scan=yml.indexOf("clamscan --infected --no-summary dist/n5-quest-android.apk");
 const publish=yml.indexOf("gh release create");
 assert.ok(gate>=0&&scan>gate&&publish>scan,"Release must scan before publishing");
});
test("security rules require RLS and safe key handling",()=>{
 const policy=read("SECURITY.md");
 for(const word of ["RLS","service_role","ClamAV","GitHub","Android","Supabase","schedule","auth.uid()"])
  assert.ok(policy.includes(word),word);
});
test("source guard covers public assets, privileged secrets and updater integrity",()=>{
 const js=read("scripts/security-check.cjs");
 for(const word of ["publishedFiles","PRIVATE KEY","service_role","sha256","Symlink","eval"])
  assert.ok(js.includes(word),word);
});

test("signed release metadata is published after the APK release and includes SHA-256",()=>{
 const yml=read(".github/workflows/android-beta-release.yml");
 const publish=yml.indexOf("gh release create");
 const manifest=yml.indexOf("node scripts/publish-android-update-manifest.cjs");
 assert.ok(publish>=0&&manifest>publish,"Static update manifest must follow successful signed release publication");
 const js=read("scripts/publish-android-update-manifest.cjs");
 for(const word of ["createHash","sha256","versionCode","downloadUrl","tag_name","stage-6-android-mvp"])
  assert.ok(js.includes(word),"Manifest generator missing "+word);
});
