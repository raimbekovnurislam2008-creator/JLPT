#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const nativeRoot = path.join(root, "android/app/src/main");
if (!fs.existsSync(path.join(nativeRoot, "AndroidManifest.xml")))
  throw new Error("Android project missing. Run npx cap add android first.");
const mains = [];
function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) walk(full);
    else if (item.name === "MainActivity.java") mains.push(full);
  }
}
walk(path.join(nativeRoot, "java"));
if (mains.length !== 1) throw new Error("Expected exactly one MainActivity.java");
const mainPath = mains[0];
let main = fs.readFileSync(mainPath, "utf8");
const pkg = /^package\s+([\w.]+)\s*;/m.exec(main);
if (!pkg) throw new Error("Missing Java package declaration");
if (!main.includes("registerPlugin(N5QuestUpdaterPlugin.class)")) {
  if (/void\s+onCreate\s*\(/.test(main)) throw new Error("Existing onCreate needs review");
  const anchor = "public class MainActivity extends BridgeActivity {";
  if (!main.includes(anchor)) throw new Error("Unexpected MainActivity");
  main = main.replace(anchor, anchor +
    "\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n" +
    "        registerPlugin(N5QuestUpdaterPlugin.class);\n" +
    "        super.onCreate(savedInstanceState);\n    }\n");
  fs.writeFileSync(mainPath, main);
}
const java = fs.readFileSync(path.join(root, "native/android/N5QuestUpdaterPlugin.java"), "utf8");
fs.writeFileSync(path.join(path.dirname(mainPath), "N5QuestUpdaterPlugin.java"),
  java.replace("__N5_PACKAGE__", pkg[1]));
const manifestPath = path.join(nativeRoot, "AndroidManifest.xml");
let manifest = fs.readFileSync(manifestPath, "utf8");
if (!manifest.includes("android.permission.REQUEST_INSTALL_PACKAGES")) {
  const anchor = /(<manifest\b[^>]*>)/;
  if (!anchor.test(manifest)) throw new Error("Unexpected Android manifest");
  manifest = manifest.replace(anchor, "$1\n    " +
    '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />');
}
if (!manifest.includes(".updateprovider")) {
  const provider = '\n        <provider android:name="androidx.core.content.FileProvider"\n' +
    '            android:authorities="__APP_ID__.updateprovider"\n' +
    '            android:exported="false" android:grantUriPermissions="true">\n' +
    '            <meta-data android:name="android.support.FILE_PROVIDER_PATHS"\n' +
    '                android:resource="@xml/n5quest_update_paths" />\n' +
    '        </provider>\n';
  const opening = /(<application\b[^>]*>)/;
  if (!opening.test(manifest)) throw new Error("Missing application element");
  manifest = manifest.replace(opening, (_, tag) =>
    tag + provider.replace("__APP_ID__", "$" + "{applicationId}"));
}
fs.writeFileSync(manifestPath, manifest);
const xmlDir = path.join(nativeRoot, "res/xml");
fs.mkdirSync(xmlDir, { recursive: true });
fs.writeFileSync(path.join(xmlDir, "n5quest_update_paths.xml"),
  '<?xml version="1.0" encoding="utf-8"?>\n' +
  '<paths xmlns:android="http://schemas.android.com/apk/res/android">\n' +
  '    <cache-path name="updates" path="updates/" />\n</paths>\n');
console.log("N5 Quest in-app updater integrated into:", pkg[1]);
require("./integrate-android-launcher.cjs");
