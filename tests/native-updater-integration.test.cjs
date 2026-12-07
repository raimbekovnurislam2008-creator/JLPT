"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");

test("native Android updater installer injects plugin, provider and permission idempotently", () => {
  // Local isolated fixture: no Android SDK needed to test source wiring.
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "n5quest-native-"));
  try {
    const scripts = path.join(fixture, "scripts");
    const native = path.join(fixture, "native/android");
    const base = path.join(fixture, "android/app/src/main");
    const javaRoot = path.join(base, "java/com/n5quest/app/beta");
    fs.mkdirSync(scripts, {recursive:true});
    fs.mkdirSync(native, {recursive:true});
    fs.mkdirSync(javaRoot, {recursive:true});
    const root = path.join(__dirname, "..");
    fs.copyFileSync(path.join(root, "scripts/integrate-android-updater.cjs"),
      path.join(scripts, "integrate-android-updater.cjs"));
    fs.copyFileSync(path.join(root, "native/android/N5QuestUpdaterPlugin.java"),
      path.join(native, "N5QuestUpdaterPlugin.java"));
    fs.copyFileSync(path.join(root, "scripts/integrate-android-launcher.cjs"),
      path.join(scripts, "integrate-android-launcher.cjs"));
    fs.copyFileSync(path.join(root, "native/android/n5quest-launcher.webp"),
      path.join(native, "n5quest-launcher.webp"));
    const main = path.join(javaRoot, "MainActivity.java");
    const manifest = path.join(base, "AndroidManifest.xml");
    fs.writeFileSync(main, "package com.n5quest.app.beta;\n" +
      "import com.getcapacitor.BridgeActivity;\n" +
      "public class MainActivity extends BridgeActivity {}\n");
    fs.writeFileSync(manifest, '<?xml version="1.0" encoding="utf-8"?>\n' +
      '<manifest xmlns:android="http://schemas.android.com/apk/res/android">' +
      '<application android:label="N5 Quest Beta" android:theme="@style/AppTheme">' +
      '</application></manifest>');
    // The mock main uses braces on a single line, as accepted by generator.
    const run = () => spawnSync(process.execPath,
      [path.join(scripts,"integrate-android-updater.cjs")], {encoding:"utf8"});
    const first=run();
    assert.equal(first.status,0,first.stderr);
    const mainText=fs.readFileSync(main,"utf8");
    const manifestText=fs.readFileSync(manifest,"utf8");
    assert.match(mainText,/registerPlugin\(N5QuestUpdaterPlugin\.class\)/);
    assert.match(manifestText,/android\.permission\.REQUEST_INSTALL_PACKAGES/);
    assert.match(manifestText,/\$\{applicationId\}\.updateprovider/);
    assert.match(manifestText,/@xml\/n5quest_update_paths/);
    assert.ok(manifestText.includes('android:icon="@drawable/n5quest_launcher"'));
    assert.ok(manifestText.includes('android:roundIcon="@drawable/n5quest_launcher"'));
    assert.deepEqual(fs.readFileSync(path.join(base,"res/drawable-nodpi/n5quest_launcher_art.webp")),
      fs.readFileSync(path.join(native,"n5quest-launcher.webp")));
    assert.match(fs.readFileSync(path.join(base,"res/drawable-v26/n5quest_launcher.xml"),"utf8"), /<adaptive-icon/);
    assert.match(fs.readFileSync(path.join(base,"res/drawable/n5quest_launcher.xml"),"utf8"), /<bitmap/);
    assert.match(fs.readFileSync(path.join(javaRoot,"N5QuestUpdaterPlugin.java"),"utf8"),
      /package com\.n5quest\.app\.beta;/);
    assert.match(fs.readFileSync(path.join(base,"res/xml/n5quest_update_paths.xml"),"utf8"),
      /cache-path name="updates"/);
    const second=run();
    assert.equal(second.status,0,second.stderr);
    const now=fs.readFileSync(manifest,"utf8");
    assert.equal((now.match(/updateprovider/g)||[]).length,1);
    assert.equal((now.match(/android:icon=/g)||[]).length,1);
    assert.equal((now.match(/android:roundIcon=/g)||[]).length,1);
    assert.equal((fs.readFileSync(main,"utf8").match(/registerPlugin/g)||[]).length,1);
  } finally {
    fs.rmSync(fixture,{recursive:true,force:true});
  }
});
