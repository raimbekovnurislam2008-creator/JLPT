/* N5 Quest user profile: account/settings UI only. It never stores or resets progress. */
(() => {
  "use strict";
  const dictionary = {
    ru: {updateChecking:"Проверка обновлений",title:"Профиль",heading:"Мой профиль",subtitle:"Твой аккаунт, настройки и сохранение путешествия по японскому языку.",days:"дней",lessons:"уроков",account:"Аккаунт и облако",cloudHelp:"Войди, чтобы сохранять прогресс между телефоном и сайтом.",preferences:"Настройки",language:"Язык приложения",languageHelp:"Язык кнопок и объяснений",statistics:"Моя статистика",statisticsHelp:"XP, история и достижения",handwriting:"Письмо кандзи",handwritingHelp:"Тренировка написания",updates:"Обновления приложения",updatesHelp:"Новые версии N5 Quest Beta и исправления ошибок.",webUpdates:"Проверка APK доступна в Android Beta. Веб-версия обновляется через сайт.",data:"Данные и безопасность",resetHelp:"Сброс прогресса удаляет данные обучения. Используй только при необходимости."},
    en: {updateChecking:"Update status",title:"Profile",heading:"My profile",subtitle:"Your account, preferences and Japanese learning journey.",days:"days",lessons:"lessons",account:"Account and cloud",cloudHelp:"Sign in to sync progress between your phone and the website.",preferences:"Settings",language:"App language",languageHelp:"Buttons and explanations",statistics:"My statistics",statisticsHelp:"XP, history and achievements",handwriting:"Kanji writing",handwritingHelp:"Handwriting practice",updates:"App updates",updatesHelp:"New N5 Quest Beta releases and bug fixes.",webUpdates:"APK updates are available in Android Beta. The web app is updated online.",data:"Data and security",resetHelp:"Resetting progress clears learning data. Use only when necessary."},
    ja: {updateChecking:"更新状況",title:"プロフィール",heading:"マイプロフィール",subtitle:"アカウント、設定、日本語学習の記録。",days:"日",lessons:"レッスン",account:"アカウントとクラウド",cloudHelp:"ログインするとスマホとウェブで学習進捗が同期されます。",preferences:"設定",language:"表示言語",languageHelp:"ボタンと解説の言語",statistics:"学習の記録",statisticsHelp:"XP、履歴、実績",handwriting:"漢字の書き取り",handwritingHelp:"書き取りの練習",updates:"アプリの更新",updatesHelp:"N5 Quest Beta の新機能と修正。",webUpdates:"APK の更新確認は Android Beta で利用できます。ウェブ版はオンラインで更新されます。",data:"データとセキュリティ",resetHelp:"進捗のリセットは学習データを削除します。必要な場合だけ使用してください。"}
  };
  function renderProfile() {
    const lang = document.querySelector("#language")?.value || "ru";
    const copy = dictionary[lang] || dictionary.ru;
    document.querySelectorAll("[data-profile-i18n]").forEach(node => {
      const key = node.dataset.profileI18n;
      if (Object.hasOwn(copy, key)) node.textContent = copy[key];
    });
    document.querySelectorAll('.nav-btn[data-page="profile"] .nav-label').forEach(node => { node.textContent = copy.title; });
    if (document.querySelector("#page-profile.active")) {
      const title = document.querySelector("#pageTitle");
      if (title) title.textContent = copy.title;
    }
    window.n5QuestPersonalization?.render();
    // Read only existing progress state. Never write localStorage from the profile.
    if (typeof state !== "undefined" && state) {
      const fields = [
        ["#profileXP", Number(state.xp) || 0],
        ["#profileStreak", Number(state.streak) || 0],
        ["#profileLessons", Array.isArray(state.done) ? state.done.length : 0]
      ];
      fields.forEach(([selector, value]) => {
        const el = document.querySelector(selector);
        if (el) el.textContent = String(value);
      });
    }
  }
  window.n5QuestProfile = { render: renderProfile, title: () => dictionary[document.querySelector("#language")?.value]?.title || dictionary.ru.title };
  document.querySelector("#language")?.addEventListener("change", renderProfile);
  renderProfile();
})();
