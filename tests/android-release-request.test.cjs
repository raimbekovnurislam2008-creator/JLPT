"use strict";
const fs=require("node:fs");
const path=require("node:path");
const {test}=require("node:test");
const assert=require("node:assert/strict");
const base=path.join(__dirname,"..");
const read=(p)=>fs.readFileSync(path.join(base,p),"utf8");
test("signed Beta supports deliberate release requests while preserving tag pushes",()=>{
 const y=read(".github/workflows/android-beta-release.yml");
 assert.match(y,/branches:\s*\n\s*- stage-6-android-mvp/);
 assert.match(y,/paths:\s*\n\s*- 'release-requests\/android-beta\.txt'/);
 assert.match(y,/tags:\s*\n\s*- 'android-beta-\*'/);
 assert.match(y,/git diff-tree --no-commit-id --name-only -r/);
 assert.match(y,/gh api --method POST "repos\/\$GITHUB_REPOSITORY\/git\/refs"/);
 assert.match(y,/git fetch origin stage-6-android-mvp/);
 assert.match(y,/gh release create "\$RELEASE_TAG"/);
 assert.match(y,/N5_RELEASE_TAG:/);
});
test("release remains gated on successful tests, security scan and signed APK",()=>{
 const y=read(".github/workflows/android-beta-release.yml");
 const a=y.indexOf("npm test");
 const b=y.indexOf("npm audit --omit=dev --audit-level=high");
 const c=y.indexOf("assembleRelease");
 const d=y.indexOf("clamscan --infected --no-summary dist/n5-quest-android.apk");
 const e=y.indexOf("gh release create");
 const f=y.indexOf("node scripts/publish-android-update-manifest.cjs");
 assert.ok(a>=0 && a<b && b<c && c<d && d<e && e<f);
 assert.match(y,/N5_ANDROID_KEYSTORE_BASE64/);
 assert.match(y,/N5_ANDROID_STORE_PASSWORD/);
});
test("release request has a valid non-downgrading version and contains no secrets",()=>{
 const s=read("release-requests/android-beta.txt").trim();
 const match=/^android-beta-([0-9]{4,})$/.exec(s);
 assert.ok(match,"Release request must contain only android-beta-VERSION");
 const version=Number(match[1]);
 assert.ok(Number.isSafeInteger(version)&&version>=10001&&version<=2000000000);
 const published=JSON.parse(read("www/android-update-manifest.json"));
 assert.ok(version>=published.versionCode,
   "Release version cannot go backwards from published Beta");
 assert.match(read("scripts/publish-android-update-manifest.cjs"),/process\.env\.N5_RELEASE_TAG\|\|process\.env\.GITHUB_REF_NAME/);
});
