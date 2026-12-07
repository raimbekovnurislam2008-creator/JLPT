"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const script = fs.readFileSync(path.join(__dirname, "../www/js/android-updater.js"), "utf8");
const base = "https://github.com/raimbekovnurislam2008-creator/JLPT/releases/tag/";
const assetBase = "https://github.com/raimbekovnurislam2008-creator/JLPT/releases/download/";
const digest = "a".repeat(64);
function release(code, extras = {}) {
  return {
    tag_name: "android-beta-" + code,
    draft: false,
    html_url: base + "android-beta-" + code,
    assets: [{ name: "n5-quest-android.apk", state: "uploaded",
      browser_download_url: assetBase + "android-beta-" + code + "/n5-quest-android.apk",
      digest: "sha256:" + digest }],
    ...extras
  };
}
function harness({ native = true, build = "10001", data = [], language = "ru", appId = "com.n5quest.app.beta", installerAvailable = true, apiStatus = 200, manifest = null } = {}) {
  const controls = {};
  for (const id of ["#androidUpdateTitle", "#androidUpdateStatus", "#androidUpdateCheck", "#androidUpdateLater", "#androidUpdateInstall", "#androidUpdateReleases"]) {
    controls[id] = {
      textContent: "", hidden: false, disabled: false, listeners: {},
      addEventListener(type, handler) { this.listeners[type] = handler; }
    };
  }
  let parentTouched = false;
  const panel = {
    innerHTML: "", className: "", setAttribute() {},
    querySelector(sel) { return controls[sel]; }
  };
  const lang = { value: language, addEventListener() {} };
  const memory = new Map();
  let opened = null;
  let installs = [];
  let fakeError = null;
  let fetches = 0;
  const window = {
    Capacitor: {
      isNativePlatform: () => native,
      Plugins: {
        App: { getInfo: async () => ({ build, id: appId }), addListener: async () => ({ remove() {} }) },
        Browser: { open: async ({ url }) => { opened = url; } },
        N5QuestInstaller: { installUpdate: async options => { installs.push(options); if(fakeError)throw fakeError; return {installerOpened:true}; },
          addListener: async () => ({remove(){}}) }
      }
    }
  };
  if (!installerAvailable) delete window.Capacitor.Plugins.N5QuestInstaller;
  const document = {
    querySelector(selector) {
      if (selector === ".main .topbar") return { insertAdjacentElement: () => { parentTouched = true; } };
      if (selector === "#language") return lang;
      return null;
    },
    createElement: () => panel
  };
  const context = {
    window, document, console,
    fetch: async url => {
      fetches++;
      if (url.includes("raw.githubusercontent.com")) {
        return manifest ? {ok:true,status:200,json:async()=>manifest} : {ok:false,status:404};
      }
      return {ok:apiStatus===200,status:apiStatus,json:async()=>data};
    },
    localStorage: {
      getItem: key => memory.get(key) || null,
      setItem: (key, value) => memory.set(key, value)
    },
    AbortController,
    Date,
    setTimeout: () => 1,
    clearTimeout: () => {}
  };
  vm.runInNewContext(script, context, { filename: "android-updater.js" });
  return { window, controls, get opened() { return opened; }, get installs() { return installs; },
    setInstallError(error) { fakeError = error; }, get fetches() { return fetches; }, get parentTouched() { return parentTouched; } };
}

test("browser build never injects update UI", () => {
  const h = harness({ native: false });
  assert.equal(h.window.n5QuestUpdater, undefined);
  assert.equal(h.parentTouched, false);
});

test("newer APK is offered, not automatically installed or opened", async () => {
  const h = harness({ data: [release(10002)] });
  assert.equal(h.parentTouched, true);
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.controls["#androidUpdateInstall"].hidden, false);
  assert.match(h.controls["#androidUpdateStatus"].textContent, /Доступна новая версия/);
  assert.equal(h.opened, null, "No download/opening without user tap");
  await h.controls["#androidUpdateInstall"].listeners.click();
  assert.equal(h.opened, null, "No GitHub browser navigation");
  assert.equal(h.installs.length, 1);
  assert.equal(h.installs[0].url, assetBase + "android-beta-10002/n5-quest-android.apk");
  assert.equal(h.installs[0].sha256, digest);
  assert.equal(h.installs[0].versionCode, 10002);
  assert.match(h.controls["#androidUpdateInstall"].textContent,/Beta 10002/);
  assert.equal(h.controls["#androidUpdateReleases"].hidden,true);
});

test("older or same version not offered", async () => {
  const h = harness({ data: [release(10000), release(10001)] });
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.controls["#androidUpdateInstall"].hidden, true);
  assert.match(h.controls["#androidUpdateStatus"].textContent, /актуальная/);
  assert.match(h.controls["#androidUpdateStatus"].textContent, /10001/);
});

test("select highest acceptable version irrespective of response order", () => {
  const h = harness();
  const result = h.window.n5QuestUpdater.latestCompatibleRelease(
    [release(10003), release(10005), release(10004)], 10001
  );
  assert.equal(result.versionCode, 10005);
  assert.equal(result.downloadUrl, assetBase + "android-beta-10005/n5-quest-android.apk");
});

test("reject drafts, wrong release URLs and releases without uploaded APK", () => {
  const h = harness();
  const result = h.window.n5QuestUpdater.latestCompatibleRelease([
    release(90000, { draft: true }),
    release(89999, { html_url: "https://attacker.example/app.apk" }),
    release(80000, { assets: [] }),
    release(10100, { assets: [{ name: "another.apk", state: "uploaded" }] }),
    release(10002)
  ], 10001);
  assert.equal(result.versionCode, 10002);
});

test("localized update label uses selected language", async () => {
  const h = harness({ language: "ja", data: [release(10002)] });
  await h.window.n5QuestUpdater.checkNow();
  assert.match(h.controls["#androidUpdateStatus"].textContent, /新しいバージョン/);
});

test("later action hides prompt but manual check can show it again", async () => {
  const h = harness({ data: [release(10002)] });
  await h.window.n5QuestUpdater.checkNow();
  h.controls["#androidUpdateLater"].listeners.click();
  assert.equal(h.controls["#androidUpdateInstall"].hidden, true);
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.controls["#androidUpdateInstall"].hidden, false);
});

test("reject APK without checksum or with forged URL", () => {
  const h = harness();
  const badUrl = release(10004);
  badUrl.assets[0].browser_download_url = "https://attacker.example/malware.apk";
  const noDigest = release(10005);
  delete noDigest.assets[0].digest;
  const found = h.window.n5QuestUpdater.latestCompatibleRelease(
    [badUrl, noDigest, release(10002)], 10001
  );
  assert.equal(found.versionCode, 10002);
});

test("installation permission request happens in Android, not a GitHub page", async () => {
  const h = harness({data:[release(10002)]});
  await h.window.n5QuestUpdater.checkNow();
  h.setInstallError({code:"INSTALL_PERMISSION_REQUIRED"});
  await h.controls["#androidUpdateInstall"].listeners.click();
  assert.equal(h.opened,null);
  assert.match(h.controls["#androidUpdateStatus"].textContent,/Разреши установку/);
  assert.equal(h.installs.length,1);
});

test("manual check shows installed build even without any published newer APK", async () => {
  const h = harness({build:"10004", data:[release(10004), release(10003)]});
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.controls["#androidUpdateInstall"].hidden, true);
  assert.match(h.controls["#androidUpdateStatus"].textContent,/10004/);
  assert.equal(h.window.n5QuestUpdater.state().statusKey,"current");
  assert.equal(h.window.n5QuestUpdater.state().installedBuild,10004);
});

test("native installer errors are visible instead of an inert Update button", async () => {
  const h = harness({data:[release(10005)]});
  await h.window.n5QuestUpdater.checkNow();
  h.setInstallError({code:"UPDATE_FAILED",message:"APK checksum mismatch"});
  await h.controls["#androidUpdateInstall"].listeners.click();
  assert.match(h.controls["#androidUpdateStatus"].textContent,/checksum mismatch/);
  assert.equal(h.controls["#androidUpdateInstall"].disabled,false);
  assert.equal(h.installs.length,1);
});

test("legacy Android package keeps the update panel visible with clear guidance", async () => {
  const h = harness({ appId:"com.n5quest.app", data:[release(10005)] });
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.window.n5QuestUpdater.state().legacyPackage, true);
  assert.equal(h.controls["#androidUpdateCheck"].disabled, true);
  assert.match(h.controls["#androidUpdateStatus"].textContent, /не поддерживает обновления Beta/);
  assert.equal(h.controls["#androidUpdateInstall"].hidden, true);
});

test("current signed Beta always has a visible manual check control", async () => {
  const h = harness({ build:"10004", data:[release(10004)] });
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.controls["#androidUpdateCheck"].hidden, false);
  assert.equal(h.controls["#androidUpdateCheck"].disabled, false);
  assert.match(h.controls["#androidUpdateCheck"].textContent,/Проверить обновления/);
  assert.match(h.controls["#androidUpdateStatus"].textContent,/10004/);
  assert.equal(h.controls["#androidUpdateInstall"].hidden,true);
});

test("missing native installer shows safe manual release fallback, not broken update", async () => {
  const h = harness({ installerAvailable:false, data:[release(10006)] });
  assert.equal(h.parentTouched,true);
  assert.match(h.controls["#androidUpdateTitle"].textContent,/Обновления N5 Quest/);
  assert.match(h.controls["#androidUpdateCheck"].textContent,/Проверить обновления/);
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.controls["#androidUpdateInstall"].hidden,true);
  assert.equal(h.controls["#androidUpdateReleases"].hidden,false);
  assert.match(h.controls["#androidUpdateStatus"].textContent,/Автоматическая установка недоступна/);
  assert.equal(h.installs.length,0);
});

test("GitHub API HTTP 403 shows official releases button rather than a dead end", async () => {
  const h = harness({apiStatus:403});
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.window.n5QuestUpdater.state().statusKey,"rateLimited");
  assert.equal(h.controls["#androidUpdateReleases"].hidden,false);
  assert.match(h.controls["#androidUpdateStatus"].textContent,/403/);
  await h.controls["#androidUpdateReleases"].listeners.click();
  assert.equal(h.opened,"https://github.com/raimbekovnurislam2008-creator/JLPT/releases");
});
test("private GitHub repo HTTP 404 offers a signed-in manual update path without a misleading network error", async () => {
  const h = harness({apiStatus:404,build:"10014"});
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.window.n5QuestUpdater.state().statusKey, "privateRepo");
  assert.equal(h.window.n5QuestUpdater.state().installedBuild, 10014);
  assert.equal(h.controls["#androidUpdateInstall"].hidden, true, "Never install an unverified APK");
  assert.equal(h.controls["#androidUpdateReleases"].hidden, false);
  assert.match(h.controls["#androidUpdateStatus"].textContent, /GitHub.*HTTP 404.*закрытого репозитория/);
  assert.match(h.controls["#androidUpdateStatus"].textContent, /не удаляй приложение/i);
  assert.doesNotMatch(h.controls["#androidUpdateStatus"].textContent, /Update API HTTP 404/);
  await h.controls["#androidUpdateReleases"].listeners.click();
  assert.equal(h.opened, "https://github.com/raimbekovnurislam2008-creator/JLPT/releases");
  assert.equal(h.installs.length, 0);
});

test("private repo error is translated into English and Japanese", async () => {
  for (const language of ["en","ja"]) {
    const h=harness({apiStatus:404,language});
    await h.window.n5QuestUpdater.checkNow();
    assert.equal(h.window.n5QuestUpdater.state().statusKey,"privateRepo");
    assert.match(h.controls["#androidUpdateStatus"].textContent,/404/);
    assert.equal(h.controls["#androidUpdateReleases"].hidden,false);
  }
});

test("verified static update manifest avoids GitHub API and securely installs APK", async () => {
  const manifest={
    versionCode:10013,tag_name:"android-beta-10013",
    html_url:base+"android-beta-10013",
    downloadUrl:assetBase+"android-beta-10013/n5-quest-android.apk",
    sha256:digest
  };
  const h=harness({manifest,apiStatus:403,build:"10012"});
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.window.n5QuestUpdater.state().latestBuild,10013);
  assert.equal(h.fetches,1,"API is not contacted when valid manifest is available");
  assert.equal(h.controls["#androidUpdateReleases"].hidden,true,"Use in-app update rather than duplicate Releases button");
  await h.controls["#androidUpdateInstall"].listeners.click();
  assert.equal(h.installs[0].sha256,digest);
});
test("forged or incomplete static manifest is ignored and no unverified APK installs", async () => {
 const manifest={versionCode:10013,tag_name:"android-beta-10013",
  html_url:"https://attacker.example/evil",downloadUrl:assetBase+"android-beta-10013/n5-quest-android.apk",
  sha256:digest};
 const h=harness({manifest,apiStatus:403});
 await h.window.n5QuestUpdater.checkNow();
 assert.equal(h.controls["#androidUpdateInstall"].hidden,true);
 assert.equal(h.controls["#androidUpdateReleases"].hidden,false);
});
test("when manifest version is installed no repeated API requests are needed",async()=>{
 const manifest={versionCode:10013,tag_name:"android-beta-10013",
  html_url:base+"android-beta-10013",
  downloadUrl:assetBase+"android-beta-10013/n5-quest-android.apk",
  sha256:digest};
 const h=harness({build:"10013",manifest,apiStatus:403});
 await h.window.n5QuestUpdater.checkNow();
 assert.equal(h.window.n5QuestUpdater.state().statusKey,"current");
 assert.equal(h.fetches,1);
});

test("network error keeps the official releases button visible for manual recovery",async()=>{
 const h=harness({apiStatus:503});
 await h.window.n5QuestUpdater.checkNow();
 assert.equal(h.window.n5QuestUpdater.state().statusKey,"offline");
 assert.equal(h.controls["#androidUpdateReleases"].hidden,false);
 assert.match(h.controls["#androidUpdateStatus"].textContent,/релизы/);
 await h.controls["#androidUpdateReleases"].listeners.click();
 assert.equal(h.opened,"https://github.com/raimbekovnurislam2008-creator/JLPT/releases");
});
test("in-app update view keeps redundant Releases action hidden when up to date",async()=>{
 const h=harness({build:"10015",manifest:{
  versionCode:10015,tag_name:"android-beta-10015",
  html_url:base+"android-beta-10015",
  downloadUrl:assetBase+"android-beta-10015/n5-quest-android.apk",
  sha256:digest
 }});
 await h.window.n5QuestUpdater.checkNow();
 assert.equal(h.window.n5QuestUpdater.state().statusKey,"current");
 assert.equal(h.controls["#androidUpdateReleases"].hidden,true);
 assert.equal(h.fetches,1,"Use verified manifest without redundant API call");
});
test("both update endpoints have independent bounded timeouts",()=>{
 assert.match(script,/async function fetchBounded\(/);
 assert.match(script,/async function getInstalledInfo\(/);
 assert.match(script,/fetchBounded\(MANIFEST_URL/);
 assert.match(script,/fetchBounded\(RELEASES_API/);
 assert.doesNotMatch(script,/controller\.signal,\n\s*cache:/);
});

test("persistent official releases link is part of profile even when updater fails to initialize",()=>{
 const html=fs.readFileSync(path.join(__dirname,"../www/index.html"),"utf8");
 const style=fs.readFileSync(path.join(__dirname,"../www/css/profile-personalize.css"),"utf8");
 assert.match(html,/class="profile-updates-manual-link"/);
 assert.match(html,/href="https:\/\/github\.com\/raimbekovnurislam2008-creator\/JLPT\/releases"/);
 assert.match(style,/\.profile-updates-manual-link/);
});
test("legacy-package status never leaves the update check stuck busy",async()=>{
 const h=harness({appId:"com.n5quest.app"});
 await h.window.n5QuestUpdater.checkNow();
 await h.window.n5QuestUpdater.checkNow();
 assert.equal(h.window.n5QuestUpdater.state().busy,false);
 assert.equal(h.window.n5QuestUpdater.state().statusKey,"legacy");
});

test("a public Beta 10029 detects Beta 10030 and updates inside Android", async () => {
  const manifest={
    versionCode:10030,tag_name:"android-beta-10030",
    html_url:base+"android-beta-10030",
    downloadUrl:assetBase+"android-beta-10030/n5-quest-android.apk",
    sha256:digest
  };
  const h=harness({build:"10029",manifest,apiStatus:403});
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.window.n5QuestUpdater.state().installedBuild,10029);
  assert.equal(h.window.n5QuestUpdater.state().latestBuild,10030);
  assert.equal(h.controls["#androidUpdateInstall"].hidden,false);
  assert.equal(h.controls["#androidUpdateReleases"].hidden,true);
  assert.match(h.controls["#androidUpdateInstall"].textContent,/Обновить · Beta 10030/);
  await h.controls["#androidUpdateInstall"].listeners.click();
  assert.equal(h.installs.length,1);
  assert.equal(h.installs[0].url,manifest.downloadUrl);
  assert.equal(h.installs[0].sha256,digest);
  assert.equal(h.opened,null,"APK must be downloaded by the native plugin, not GitHub browser");
});
test("a forged current-version manifest cannot suppress the public Releases fallback", async () => {
  const forged={
    versionCode:10029,tag_name:"android-beta-10029",
    html_url:"https://attacker.example/10029",
    downloadUrl:assetBase+"android-beta-10029/n5-quest-android.apk",
    sha256:digest
  };
  const h=harness({build:"10029",manifest:forged,data:[release(10030)]});
  await h.window.n5QuestUpdater.checkNow();
  assert.equal(h.fetches,2,"Invalid manifest must trigger verified GitHub API lookup");
  assert.equal(h.window.n5QuestUpdater.state().latestBuild,10030);
});
test("automatic release checks are scheduled, bounded and recover on reconnect",()=>{
 assert.match(script,/const CHECK_INTERVAL_MS = 10 \* 60 \* 1000/);
 assert.match(script,/setTimeout\(\(\) => void checkForUpdates\(\), 600\)/);
 assert.match(script,/addListener\("appStateChange"/);
 assert.match(script,/addEventListener\?\.\("online"/);
 assert.match(script,/MANIFEST_URL \+ "\?check=" \+ Date\.now\(\)/);
});
