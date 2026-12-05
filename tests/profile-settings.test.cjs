"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "www/index.html"), "utf8");
const profile = fs.readFileSync(path.join(root, "www/js/profile.js"), "utf8");
const cloud = fs.readFileSync(path.join(root, "www/js/cloud-sync.js"), "utf8");
const updater = fs.readFileSync(path.join(root, "www/js/android-updater.js"), "utf8");
const app = fs.readFileSync(path.join(root, "www/js/app.js"), "utf8");

function matches(text, pattern) { return [...text.matchAll(pattern)].length; }

test("profile navigation available on desktop and mobile", () => {
  assert.equal(matches(html, /data-page="profile"/g), 2);
  assert.match(html, /<section id="page-profile" class="page"/);
  assert.match(html, /id="profileCloudHost"/);
  assert.match(html, /id="profileUpdateHost"/);
  assert.match(html, /id="profileXP"/);
});
test("language select is unique and moved from top bar to profile", () => {
  assert.equal(matches(html, /id="language"/g), 1);
  const topbar = html.split("</header>")[0];
  assert.doesNotMatch(topbar, /id="language"/);
  assert.match(html.split('id="page-profile"')[1], /id="language"/);
});
test("reset progress lives only in profile and still uses original confirmation", () => {
  assert.equal(matches(html, /onclick="resetProgress\(\)"/g), 1);
  assert.match(html.split('id="page-profile"')[1].split('id="page-writing"')[0], /onclick="resetProgress\(\)"/);
  assert.match(app, /function resetProgress\(\)\{if\(confirm\(/);
});
test("cloud and updater inject existing functional controls into profile", () => {
  assert.match(cloud, /accountHost\.appendChild\(panel\)/);
  assert.match(updater, /parent\.id === "profileUpdateHost"/);
  assert.match(cloud, /id="cloudLoginBtn"/);
  assert.match(cloud, /id="cloudLogoutBtn"/);
  assert.match(updater, /id="androidUpdateInstall"/);
});
test("profile renders actual XP/lessons/streak with localized labels, without writing storage", () => {
  const nodes = {};
  for (const id of ["#profileXP", "#profileStreak", "#profileLessons", "#pageTitle"]) {
    nodes[id] = { textContent: "" };
  }
  const labels = ["heading", "statistics", "account"].map(key => ({
    dataset: { profileI18n: key }, textContent: ""
  }));
  const nav = [{ textContent: "" }];
  const select = { value: "ru", handlers: {}, addEventListener(type, fn){ this.handlers[type] = fn; } };
  const document = {
    querySelector(selector) {
      if (selector === "#language") return select;
      if (selector === "#page-profile.active") return {};
      return nodes[selector] || null;
    },
    querySelectorAll(selector) {
      if (selector === "[data-profile-i18n]") return labels;
      if (selector === '.nav-btn[data-page="profile"] .nav-label') return nav;
      return [];
    }
  };
  const context = { window: {}, document, state: { xp: 142, done: [1,2,3], streak: 9 }, Object };
  vm.runInNewContext(profile, context);
  assert.equal(nodes["#profileXP"].textContent, "142");
  assert.equal(nodes["#profileLessons"].textContent, "3");
  assert.equal(nodes["#profileStreak"].textContent, "9");
  assert.equal(nav[0].textContent, "Профиль");
  select.value = "ja";
  select.handlers.change();
  assert.equal(nodes["#pageTitle"].textContent, "プロフィール");
  assert.equal(labels[0].textContent, "マイプロフィール");
});
test("mobile bottom bar keeps 5 tabs with profile instead of progress", () => {
  const mobile = html.split('<nav class="rpg-mobile-nav"')[1].split("</nav>")[0];
  assert.equal(matches(mobile, /class="nav-btn/g), 5);
  assert.match(mobile, /data-page="profile"/);
  assert.doesNotMatch(mobile, /data-page="progress"/);
  assert.match(html.split('id="page-profile"')[1], /onclick="go\('progress'\)"/);
});
