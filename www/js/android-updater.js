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
  const MANIFEST_URL = "https://raw.githubusercontent.com/" + REPO + "/stage-6-android-mvp/www/android-update-manifest.json";
  const RELEASES_PAGE = "https://github.com/" + REPO + "/releases";
  const CHECK_INTERVAL_MS = 10 * 60 * 1000;
  const capacitor = window.Capacitor;
  if (!capacitor || typeof capacitor.isNativePlatform !== "function" || !capacitor.isNativePlatform()) return;
  const app = capacitor.Plugins?.App;
  const installer = capacitor.Plugins?.N5QuestInstaller;
  if (!app || typeof app.getInfo !== "function") return;

  const messages = {
    ru: {
      title: "Обновления N5 Quest", check: "Проверить обновления", legacy: "Эта версия N5 Quest не поддерживает обновления Beta поверх установленного приложения. Установи подписанную N5 Quest Beta, не удаляя старую до синхронизации прогресса.", checking: "Проверяем новую версию…",
      current: "Установлена актуальная версия · автопроверка включена", available: "Доступна новая версия", version: "Версия",
      install: "Обновить", nativeMissing: "Автоматическая установка недоступна в этой сборке. Открой релизы и установи подписанный APK поверх приложения.", later: "Позже", offline: "Не удалось проверить обновления. Открой релизы или попробуй позже.",
      instructions: "Скачай обновление внутри приложения и подтверди установку Android.",
      downloading: "Загружаем APK…", permission: "Разреши установку обновлений для N5 Quest Beta в настройках Android, затем нажми «Обновить» снова.", installed: "Файл проверен. Подтверди установку в окне Android.", downloadError: "Не удалось скачать и проверить APK. Проверь интернет и попробуй снова.",
      openError: "Не получилось открыть страницу обновления.",
      rateLimited: "GitHub API отклонил запрос (403). Возможно, действует ограничение запросов. Открой официальный список обновлений.",
      privateRepo: "Автопроверка недоступна: GitHub возвращает HTTP 404 для закрытого репозитория. Нажми «Открыть релизы», войди в GitHub и установи новый APK поверх N5 Quest Beta. Не удаляй приложение — так сохранится локальный прогресс.", releases: "Открыть релизы"
    },
    en: {
      title: "N5 Quest updates", check: "Check updates", legacy: "This N5 Quest package cannot install Beta updates over itself. Install signed N5 Quest Beta separately; keep your old app until progress is synced.", checking: "Checking for updates…",
      current: "Your app is up to date · automatic checks enabled", available: "A new version is available", version: "Version",
      install: "Update", nativeMissing: "In-app installation is unavailable in this build. Open releases and install the signed APK over this app.", later: "Later", offline: "Unable to check for updates. Open releases or retry later.",
      instructions: "Download the update inside the app and confirm Android installation.",
      downloading: "Downloading APK…", permission: "Allow N5 Quest Beta to install updates in Android settings, then tap Update again.", installed: "Download verified. Confirm installation in Android.", downloadError: "Unable to download and verify APK. Check your connection and retry.",
      openError: "Couldn't open the update page.",
      rateLimited: "GitHub API returned 403 (possibly rate limited). You can open the official releases.",
      privateRepo: "Automatic checks are unavailable: GitHub returns HTTP 404 for this private repository. Tap Open releases, sign in to GitHub, and install the new APK over N5 Quest Beta. Do not uninstall the app; keep your progress.", releases: "Open releases"
    },
    ja: {
      title: "N5 Quest 更新", check: "更新を確認", legacy: "この N5 Quest では Beta を上書き更新できません。進捗を同期してから別アプリの N5 Quest Beta をインストールしてください。", checking: "更新を確認中…",
      current: "最新版を利用中です · 自動確認は有効", available: "新しいバージョンがあります", version: "バージョン",
      install: "更新する", nativeMissing: "このビルドではアプリ内更新を使用できません。リリースから署名済み APK を上書きインストールしてください。", later: "後で", offline: "更新を確認できませんでした。リリースページを開くか、もう一度お試しください。",
      instructions: "アプリ内で更新をダウンロードし、Android でインストールを確認してください。",
      downloading: "APK をダウンロード中…", permission: "Android の設定で N5 Quest Beta からのインストールを許可し、更新をもう一度押してください。", installed: "ダウンロードの確認が完了しました。Android でインストールを承認してください。", downloadError: "APK の取得または検証に失敗しました。接続を確認してください。",
      openError: "更新ページを開けませんでした。",
      rateLimited: "GitHub API が 403 を返しました。公式リリースページを開けます。",
      privateRepo: "非公開リポジトリのため GitHub API は HTTP 404 を返し、自動確認はできません。「リリースを開く」から GitHub にログインし、新しい APK を現在の N5 Quest Beta に上書きインストールしてください。学習データを守るためアプリを削除しないでください。", releases: "リリースを開く"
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
      const downloadUrl = "https://github.com/" + REPO + "/releases/download/" + release.tag_name + "/" + ASSET_NAME;
      const digest = /^sha256:([0-9a-f]{64})$/i.exec(String(apk.digest || ""));
      if (apk.browser_download_url !== downloadUrl || !digest) return [];
      return [{ versionCode, url: expectedPage, downloadUrl, sha256: digest[1] }];
    });
    options.sort((a, b) => b.versionCode - a.versionCode);
    return options[0] || null;
  }

  // Static manifest is published only after the signed APK has been released.
  // This avoids GitHub's unauthenticated API rate limit without weakening SHA-256 verification.
  function compatibleManifest(manifest, installedBuild) {
    if (!manifest || typeof manifest !== "object") return null;
    const code = Number(manifest.versionCode);
    const tag = "android-beta-" + code;
    if (!Number.isSafeInteger(code) || code < 10001 || code <= installedBuild ||
        manifest.tag_name !== tag || !/^[0-9a-f]{64}$/i.test(String(manifest.sha256 || ""))) return null;
    const url = "https://github.com/" + REPO + "/releases/tag/" + tag;
    const downloadUrl = "https://github.com/" + REPO + "/releases/download/" + tag + "/" + ASSET_NAME;
    if (manifest.html_url !== url || manifest.downloadUrl !== downloadUrl) return null;
    return { versionCode: code, url, downloadUrl, sha256: manifest.sha256 };
  }
  // Keep every network request bounded. A slow raw.githubusercontent.com endpoint
  // must not consume the entire timeout and leave the GitHub API fallback inert.
  async function fetchBounded(url, options = {}, delayMs = 6500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), delayMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }
  async function getInstalledInfo() {
    // Native bridge calls can hang on older Android/WebView combinations.
    let timer;
    try {
      return await Promise.race([
        app.getInfo(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("Android version check timed out")), 5500);
        })
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchUpdateManifest(installedBuild) {
    try {
      const response = await fetchBounded(MANIFEST_URL + "?check=" + Date.now(), { cache:"no-store" }, 6000);
      if (!response.ok) return {available:false, latest:null};
      const data = await response.json();
      // A valid signed-release manifest, even for an already installed version,
      // prevents unnecessary API requests.
      // Validate the entire origin, release tag, URL, APK name and digest
      // for both newer and already-installed versions.
      const verified = compatibleManifest(data, 0);
      if (verified) {
        return { available:true, latest:verified.versionCode > installedBuild ? verified : null };
      }
    } catch (error) {
      console.warn("[N5 Quest] Update manifest unavailable:", error);
    }
    return {available:false, latest:null};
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
      <button id="androidUpdateReleases" class="android-update-check" type="button" hidden></button>
      <button id="androidUpdateLater" class="android-update-later" type="button" hidden></button>
      <button id="androidUpdateInstall" class="android-update-install" type="button" hidden></button>
    </div>
  `;
  if (parent.id === "profileUpdateHost") {
    parent.querySelector(".profile-update-fallback")?.remove();
    parent.querySelector(".profile-web-update-note")?.remove();
    parent.appendChild(panel);
  } else parent.insertAdjacentElement("afterend", panel);
  const title = panel.querySelector("#androidUpdateTitle");
  const status = panel.querySelector("#androidUpdateStatus");
  const check = panel.querySelector("#androidUpdateCheck");
  const later = panel.querySelector("#androidUpdateLater");
  const releases = panel.querySelector("#androidUpdateReleases");
  const install = panel.querySelector("#androidUpdateInstall");
  let latest = null;
  let busy = false;
  let lastCheck = 0;
  let statusKey = "checking";
  let installedBuild = null;
  let downloadPercent = null;
  let lastError = "";
  let checkError = "";
  let checkedAt = 0;
  let legacyPackage = false;

  const language = () => messages[document.querySelector("#language")?.value] ? document.querySelector("#language").value : "ru";
  const t = () => messages[language()];
  function render() {
    const m = t();
    title.textContent = m.title;
    check.textContent = m.check;
    releases.textContent = m.releases;
    later.textContent = m.later;
    install.textContent = latest ? m.install + " · Beta " + latest.versionCode : m.install;
    const nativeReady = !!(installer && typeof installer.installUpdate === "function");
    const key = legacyPackage ? "legacy"
      : ["downloading", "installed", "permission", "downloadError"].includes(statusKey)
      ? statusKey : latest && !nativeReady ? "nativeMissing" : latest ? "available" : statusKey;
    const currentBuild = Number.isSafeInteger(installedBuild) ? " · " + m.version + " " + installedBuild : "";
    status.textContent = key === "available"
      ? m.available + " (" + latest.versionCode + ")" + currentBuild + ". " + m.instructions
      : key === "downloading" ? m.downloading + (downloadPercent === null ? "" : " " + downloadPercent + "%")
      : key === "current" ? m.current + currentBuild
      : key === "rateLimited" ? m.rateLimited
      : key === "privateRepo" ? m.privateRepo + currentBuild
      : key === "nativeMissing" ? m.nativeMissing + currentBuild
      : key === "offline" ? m.offline + (checkError ? " (" + checkError + ")" : "")
      : key === "downloadError" ? m.downloadError + (lastError ? " (" + lastError + ")" : "")
      : key ? m[key] : "";
    // Keep the secondary GitHub releases action only for genuine fallback.
    // The profile also retains its independent static release link.
    const needsManualHelp = legacyPackage || !nativeReady ||
      ["rateLimited", "privateRepo", "offline", "downloadError"].includes(statusKey);
    releases.hidden = !needsManualHelp || statusKey === "downloading";
    install.hidden = !latest || legacyPackage || !nativeReady;
    later.hidden = !latest || legacyPackage || !nativeReady;
    check.disabled = busy || legacyPackage;
    install.disabled = busy;
    later.disabled = busy;
  }
  async function checkForUpdates(forced = false) {
    if (busy || (!forced && Date.now() - lastCheck < CHECK_INTERVAL_MS)) return;
    busy = true;
    latest = null;
    statusKey = "checking";
    checkError = "";
    if (legacyPackage) { statusKey = "legacy"; busy = false; render(); return; }
    render();
    lastCheck = Date.now();
    try {
      const info = await getInstalledInfo();
      // Only the separately signed Beta package can install this update in-place.
      if (info.id !== "com.n5quest.app.beta") {
        legacyPackage = true;
        statusKey = "legacy";
        latest = null;
        return;
      }
      legacyPackage = false;
      installedBuild = Number(info.build);
      if (!Number.isSafeInteger(installedBuild)) throw new Error("Invalid native build number");
      const manifest = await fetchUpdateManifest(installedBuild);
      if (manifest.available) {
        latest = manifest.latest;
      } else {
        const response = await fetchBounded(RELEASES_API, {
          headers: { Accept: "application/vnd.github+json" },
          cache: "no-store"
        }, 7000);
        if (!response.ok) {
          if (response.status === 403 || response.status === 429) {
            const error = new Error("GitHub API returned " + response.status);
            error.code = "GITHUB_RATE_LIMIT";
            throw error;
          }
          if (response.status === 404) {
            // GitHub intentionally returns 404 for unauthenticated requests to
            // private repos. Never embed a repository access token in an APK.
            const error = new Error("Private GitHub releases are not publicly available (HTTP 404)");
            error.code = "GITHUB_PRIVATE_REPO";
            throw error;
          }
          throw new Error("Update API HTTP " + response.status);
        }
        latest = latestCompatibleRelease(await response.json(), installedBuild);
      }
      const skipped = localStorage.getItem("n5quest-update-dismissed") || "";
      if (latest && !forced && String(latest.versionCode) === skipped) latest = null;
      statusKey = latest ? "available" : "current";
      checkedAt = Date.now();
    } catch (error) {
      console.warn("[N5 Quest] Check for updates:", error);
      checkError = String(error?.message || error || "").slice(0, 160);
      statusKey = error?.code === "GITHUB_PRIVATE_REPO" ? "privateRepo"
        : error?.code === "GITHUB_RATE_LIMIT" ? "rateLimited" : "offline";
      // A private repo will continue returning 404 on every resume. Keep the
      // normal throttle; manual checks still work. Retry other failures promptly.
      if (statusKey !== "privateRepo") lastCheck = 0;
    } finally {
      busy = false;
      render();
    }
  }
  async function openUpdate() {
    if (!latest || busy) return;
    const candidate = latest;
    busy = true;
    downloadPercent = null;
    lastError = "";
    statusKey = "downloading";
    render();
    try {
      // Only use the native installer, which verifies the APK and invokes Android's
      // system installation confirmation without opening GitHub or a web browser.
      if (!installer || typeof installer.installUpdate !== "function") {
        throw Object.assign(new Error("Native updater not available in this installed APK"), {code:"NATIVE_UPDATER_MISSING"});
      }
      await installer.installUpdate({
        url: candidate.downloadUrl,
        sha256: candidate.sha256,
        versionCode: candidate.versionCode
      });
      statusKey = "installed";
    } catch (error) {
      console.warn("[N5 Quest] Install update:", error);
      lastError = String(error?.message || error || "").slice(0, 160);
      statusKey = error?.code === "INSTALL_PERMISSION_REQUIRED" ? "permission" : "downloadError";
    } finally {
      busy = false;
      downloadPercent = null;
      render();
    }
  }
  // Native plugins can be absent in older APKs. Optional method invocation
  // returns undefined, so attaching .catch directly used to throw TypeError
  // before render() and button handlers ran, leaving an empty colored panel.
  if (installer && typeof installer.addListener === "function") {
    Promise.resolve(installer.addListener("downloadProgress", event => {
      if (!busy || statusKey !== "downloading") return;
      const percent = Number(event?.percent);
      if (Number.isFinite(percent)) {
        downloadPercent = Math.max(0, Math.min(100, Math.floor(percent)));
        render();
      }
    })).catch(error => console.warn("[N5 Quest] Download progress listener:", error));
  }

  releases.addEventListener("click", async () => {
    try {
      const browser = capacitor.Plugins?.Browser;
      if (browser && typeof browser.open === "function") await browser.open({url:RELEASES_PAGE});
      else window.open(RELEASES_PAGE, "_blank", "noopener,noreferrer");
    } catch (error) {
      console.warn("[N5 Quest] Open official releases:", error);
      statusKey = "offline";
      checkError = t().openError;
      render();
    }
  });
  check.addEventListener("click", () => checkForUpdates(true));
  install.addEventListener("click", openUpdate);
  later.addEventListener("click", () => {
    if (latest) localStorage.setItem("n5quest-update-dismissed", String(latest.versionCode));
    latest = null;
    statusKey = "current";
    render();
  });
  document.querySelector("#language")?.addEventListener("change", render);
  // Reconnects can happen while the app remains open in Android WebView.
  // Automatic checks detect a new release; Android still confirms installation.
  window.addEventListener?.("online", () => void checkForUpdates(true));
  if (typeof app.addListener === "function") {
    Promise.resolve(app.addListener("appStateChange", event => {
      if (event.isActive) void checkForUpdates();
    })).catch(error => console.warn("[N5 Quest] App state listener:", error));
  }

  // Public helpers aid the in-repo test harness and user-initiated rechecks.
  window.n5QuestUpdater = { checkNow: () => checkForUpdates(true), latestCompatibleRelease, compatibleManifest, state: () => ({ installedBuild, latestBuild: latest?.versionCode || null, busy, statusKey, lastError, checkError, checkedAt, legacyPackage }) };
  render();
  setTimeout(() => void checkForUpdates(), 600);
})();
