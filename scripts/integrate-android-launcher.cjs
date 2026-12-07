#!/usr/bin/env node
"use strict";
// Reapply the approved divine kitsune launcher art after Capacitor regenerates Android.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const native = path.join(root, "android/app/src/main");
const manifest = path.join(native, "AndroidManifest.xml");
const source = path.join(root, "native/android/n5quest-launcher.webp");
const art = fs.readFileSync(source);
if (art.toString("ascii", 0, 4) !== "RIFF" || art.toString("ascii", 8, 12) !== "WEBP")
  throw new Error("Invalid N5 Quest launcher WebP");
const write = (name, value) => {
  const target = path.join(native, "res", name);
  fs.mkdirSync(path.dirname(target), {recursive:true});
  fs.writeFileSync(target, value);
};
const ns = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const xml = '<?xml version="1.0" encoding="utf-8"?>\n';
write("drawable-nodpi/n5quest_launcher_art.webp", art);
write("drawable/n5quest_launcher.xml", xml +
  '<bitmap ' + ns + ' android:src="@drawable/n5quest_launcher_art" android:gravity="fill" android:filter="true" />\n');
write("values/n5quest_launcher_colors.xml", xml +
  '<resources><color name="n5quest_launcher_bg">#FAEBE5</color></resources>\n');
write("drawable-v26/n5quest_launcher_foreground.xml", xml +
  '<inset ' + ns + ' android:drawable="@drawable/n5quest_launcher_art" android:inset="16%" />\n');
write("drawable-v26/n5quest_launcher.xml", xml +
  '<adaptive-icon ' + ns + '>\n' +
  '  <background android:drawable="@color/n5quest_launcher_bg" />\n' +
  '  <foreground android:drawable="@drawable/n5quest_launcher_foreground" />\n' +
  '</adaptive-icon>\n');
let text = fs.readFileSync(manifest,"utf8");
const opening = /<application\b[^>]*>/;
if (!opening.test(text)) throw new Error("Missing Android application element");
text = text.replace(opening, tag => {
  tag = tag.replace(/\s+android:(?:icon|roundIcon)\s*=\s*(?:"[^"]*"|'[^']*')/g, "");
  return tag.replace(/>$/, ' android:icon="@drawable/n5quest_launcher" android:roundIcon="@drawable/n5quest_launcher">');
});
fs.writeFileSync(manifest,text);
console.log("N5 Quest kitsune launcher icon integrated.");
