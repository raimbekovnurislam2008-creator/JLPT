/* N5 Quest Android Beta updater.
 * Checks official GitHub Releases on app launch/foreground, but never
 * downloads/installs software without a deliberate user tap.
 * Browser / website builds stay untouched.
 */
(() => {
  "use strict";

  const REPO = "raimbekovnurislam2008-creator/JLPT";
  const RELEASES_API = "https://api.github.com/repos/" + REPO + "/releases?per_page=30";
  const ASSET_NAME = "n5-quest-android.apk";
  const CHECK_INTERVAL_MS = 60 * 60 * 1000;
  const capacitor = window.Capacitor;
  if (!capacitor || typeof capacitor.isNativePlatform !== "function" || !capacitor.isNativePlatform()) return;
  const app = capacitor.Plugins?.App;
  const browser = capacitor.Plugins?.Browser;
  if (!app || typeof app.getInfo !== "function") return;

  const messages = {
    ru: {
      title: "Обновления N5 Quest", check: "Проверить", checking: "Проверяем новую версию…",
      current: "Установлена актуальная версия", available: "Доступна новая версия",
      install: "Обновить", later: "Позже", offline: "Не удалось проверить обновления. Попробуй позже.",
      instructions: "На странице выпуска скачай APK и подтверди установку. Не удаляй приложение.",
      openError: "Не получилось открыть страницу обновления."
    },
    en: {
      title: "N5 Quest updates", check: "Check", checking: "Checking for updates…",
      current: "Your app is up to date", available: "A new version is available",
      install: "Update", later: "Later", offline: "Unable to check for updates. Try again later.",
      instructions: "Download the APK from the release page and confirm installation. Do not uninstall your app.",
      openError: "Couldn't open the update page."
    },
    ja: {
      title: "N5 Quest 更新", check: "確認", checking: "更新を確認中…",
      current: "最新版を利用中です", available: "新しいバージョンがあります",
      install: "更新する", later: "後で", offline: "更新を確認できませんでした。後でもう一度お試しください。",
      instructions: "リリースページから APK をダウンロードして更新してください。アプリは削除しないでください。",
      openError: "更新ページを開けませんでした。"
    }
  };

  function latestCompatibleRelease(releases, installedBuild) {
    if (!Array.isArray(releases)) return null;
    const build = Number(installedBuild);
    if (!Number.isSafeInteger(build) || build < 0) return null;
    const options = releases.flatMap(release => {
      if (!release || release.draft) return [];
      const tag = /^android-beta-(\d{4,})$/.exec(String(release.tag_name || ""));
      if (!tag) return [];
      const versionCode = Number(tag[1]);
      if (!Number.isSafeInteger(versionCode) || versionCode <= build) return [];
      const expectedPage = "https://github.com/" + REPO + "/releases/tag/" + release.tag_name;
      if (release.html_url !== expectedPage) return [];
      const apk = Array.isArray(release.assets)
        ? release.assets.find(asset => asset?.name === ASSET_NAME && asset?.state === "uploaded")
        : null;
      if (!apk) return [];
      return [{ versionCode, url: expectedPage }];
    });
    options.sort((a, b) => b.versionCode - a.versionCode);
    return options[0] || null;
  }

  const parent = document.querySelector("#profileUpdateHost") || document.querySelector(".main .topbar");
  if (!parent) return;
  const panel = document.createElement("section");
  panel.className = "android-update-panel";
  panel.setAttribute("aria-label", "N5 Quest updates");
  panel.innerHTML = `
    <div class="android-update-text">
      <strong id="androidUpdateTitle"></strong>
      <small id="androidUpdateStatus" role="status" aria-live="polite"></small>
    </div>
    <div class="android-update-actions">
      <button id="androidUpdateCheck" class="android-update-check" type="button"></button>
      <button id="androidUpdateLater" class="android-update-later" type="button" hidden></button>
      <button id="androidUpdateInstall" class="android-update-install" type="button" hidden></button>
    </div>
  `;
  if (parent.id === "profileUpdateHost") {
    parent.querySelector(".profile-web-update-note")?.remove();
    parent.appendChild(panel);
  } else parent.insertAdjacentElement("afterend", panel);
  const title = panel.querySelector("#androidUpdateTitle");
  const status = panel.querySelector("#androidUpdateStatus");
  const check = panel.querySelector("#androidUpdateCheck");
  const later = panel.querySelector("#androidUpdateLater");
  const install = panel.querySelector("#androidUpdateInstall");
  let latest = null;
  let busy = false;
  let lastCheck = 0;
  let statusKey = "";
  let installedBuild = null;

  const language = () => messages[document.querySelector("#language")?.value] ? document.querySelector("#language").value : "ru";
  const t = () => messages[language()];
  function render() {
    const m = t();
    title.textContent = m.title;
    check.textContent = m.check;
    later.textContent = m.later;
    install.textContent = m.install;
    const key = latest ? "available" : statusKey;
    status.textContent = key === "available"
      ? m.available + " (" + latest.versionCode + "). " + m.instructions
      : key ? m[key] : "";
    install.hidden = !latest;
    later.hidden = !latest;
    check.disabled = busy;
  }
  async function checkForUpdates(forced = false) {
    if (busy || (!forced && Date.now() - lastCheck < CHECK_INTERVAL_MS)) return;
    busy = true;
    latest = null;
    statusKey = "checking";
    render();
    lastCheck = Date.now();
    try {
      const info = await app.getInfo();
      // Only the separately signed Beta package can install this update in-place.
      if (info.id !== "com.n5quest.app.beta") { panel.hidden = true; return; }
      installedBuild = Number(info.build);
      if (!Number.isSafeInteger(installedBuild)) throw new Error("Invalid native build number");
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      let response;
      try {
        response = await fetch(RELEASES_API, {
          headers: { Accept: "application/vnd.github+json" },
          signal: controller.signal,
          cache: "no-store"
        });
      } finally {
        clearTimeout(timeout);
      }
      if (!response.ok) throw new Error("Update API HTTP " + response.status);
      latest = latestCompatibleRelease(await response.json(), installedBuild);
      const skipped = localStorage.getItem("n5quest-update-dismissed") || "";
      if (latest && !forced && String(latest.versionCode) === skipped) latest = null;
      statusKey = latest ? "available" : "current";
    } catch (error) {
      console.warn("[N5 Quest] Check for updates:", error);
      statusKey = "offline";
    } finally {
      busy = false;
      render();
    }
  }
  async function openUpdate() {
    if (!latest) return;
    const m = t();
    try {
      if (browser && typeof browser.open === "function") {
        await browser.open({ url: latest.url });
      } else {
        // For older APKs without the Browser plugin, offer a normal HTTPS link.
        window.open(latest.url, "_blank", "noopener");
      }
    } catch (error) {
      console.warn("[N5 Quest] Open update:", error);
      status.textContent = m.openError;
    }
  }

  check.addEventListener("click", () => checkForUpdates(true));
  install.addEventListener("click", openUpdate);
  later.addEventListener("click", () => {
    if (latest) localStorage.setItem("n5quest-update-dismissed", String(latest.versionCode));
    latest = null;
    statusKey = "current";
    render();
  });
  document.querySelector("#language")?.addEventListener("change", render);
  app.addListener?.("appStateChange", event => {
    if (event.isActive) void checkForUpdates();
  }).catch(error => console.warn("[N5 Quest] App state listener:", error));

  // Public helpers aid the in-repo test harness and user-initiated rechecks.
  window.n5QuestUpdater = { checkNow: () => checkForUpdates(true), latestCompatibleRelease };
  render();
  setTimeout(() => void checkForUpdates(), 600);
})();
