/* N5 Quest — Android Capacitor shell integration.
   Keep the web version usable: this file is inert in ordinary browsers. */
(() => {
  "use strict";
  const capacitor = window.Capacitor;
  const isNative = !!(capacitor && typeof capacitor.isNativePlatform === "function" && capacitor.isNativePlatform());
  if (!isNative) return;

  document.documentElement.classList.add("n5-native-android");

  // Capacitor's JavaScript bridge must not compete with an old PWA Service Worker.
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations()
      .then(registrations => Promise.all(registrations.map(reg => reg.unregister())))
      .catch(error => console.warn("[N5 Quest] Service Worker cleanup:", error));
  }

  const nativeApp = capacitor.Plugins && capacitor.Plugins.App;
  if (!nativeApp || typeof nativeApp.addListener !== "function") return;

  nativeApp.addListener("backButton", () => {
    const dialogs = [...document.querySelectorAll("dialog[open]")];
    if (dialogs.length) {
      dialogs[dialogs.length - 1].close();
      return;
    }

    const active = document.querySelector(".page.active");
    const page = active && active.id ? active.id.replace(/^page-/, "") : "home";
    if (page === "quiz") {
      // Use the existing in-app back control so exam timer cleanup still runs.
      const back = document.querySelector("#page-quiz .back-btn");
      if (back) back.click();
      else if (typeof go === "function") go("practice");
    } else if (page === "kitsune") {
      if (window.n5QuestKitsuneUI?.close) window.n5QuestKitsuneUI.close();
      else if (typeof go === "function") go("profile");
    } else if (page === "lesson") {
      if (typeof go === "function") go("learn");
    } else if (page === "writing") {
      if (typeof go === "function") go("practice");
    } else if (page !== "home") {
      if (typeof go === "function") go("home");
    } else if (typeof nativeApp.minimizeApp === "function") {
      nativeApp.minimizeApp().catch(error => console.warn("[N5 Quest] Minimize:", error));
    }
  }).catch(error => console.warn("[N5 Quest] Native back button:", error));
})();
