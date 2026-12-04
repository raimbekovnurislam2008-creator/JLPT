/* N5 Quest Stage 5 — Supabase cloud progress sync
   The publishable key is intended for browser use. Row Level Security
   must remain enabled on public.n5_user_data.
*/
(() => {
  "use strict";

  const SUPABASE_URL = "https://jmnfmgdlmabqzmsukqgm.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_F3f00Q3h0WTX7RsHgpyEUw_mNSQUe1j";
  const GOOGLE_OAUTH_ENABLED = false; // Set true only after enabling Google in Supabase.
  const TABLE = "n5_user_data";

  const style = document.createElement("style");
  style.textContent = `
    .cloud-panel{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 22px;padding:15px 18px;background:#fff;border:1px solid #e9e7f0;border-radius:15px}
    .cloud-copy{min-width:0}.cloud-title{font-size:13px;font-weight:800;margin:0 0 4px;color:#24243a}.cloud-status{font-size:11px;color:#85849a;line-height:1.5}
    .cloud-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.cloud-btn{border:0;border-radius:9px;padding:10px 13px;background:#7161c5;color:#fff;font:700 11px Manrope,sans-serif;cursor:pointer}
    .cloud-btn:disabled{opacity:.55;cursor:not-allowed}.cloud-btn.secondary{background:#efedf4;color:#514b69}
    @media(max-width:680px){.cloud-panel{align-items:flex-start;flex-direction:column}.cloud-actions{width:100%}.cloud-btn{flex:1}}
  `;
  document.head.appendChild(style);

  const panel = document.createElement("section");
  panel.className = "cloud-panel";
  panel.innerHTML = `
    <div class="cloud-copy">
      <div class="cloud-title">☁️ Облачное сохранение N5 Quest</div>
      <div class="cloud-status" id="cloudStatus" aria-live="polite">Проверяем подключение…</div>
    </div>
    <div class="cloud-actions">
      <button class="cloud-btn" id="cloudGoogleBtn" type="button" disabled>Войти через Google — позже</button>
      <button class="cloud-btn secondary" id="cloudLogoutBtn" type="button" hidden>Выйти</button>
    </div>`;
  const topbar = document.querySelector(".topbar");
  if (topbar) topbar.insertAdjacentElement("afterend", panel);

  const statusEl = document.getElementById("cloudStatus");
  const googleBtn = document.getElementById("cloudGoogleBtn");
  const logoutBtn = document.getElementById("cloudLogoutBtn");
  const setStatus = (message) => { if (statusEl) statusEl.textContent = message; };

  if (!window.supabase || !window.supabase.createClient) {
    setStatus("Не удалось загрузить библиотеку Supabase. Пока прогресс хранится на этом устройстве.");
    return;
  }

  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
  let currentUser = null;
  let syncTimer = null;
  let syncing = false;
  let queued = false;

  function mergeProgress(localData, cloudData) {
    const local = localData && typeof localData === "object" ? localData : {};
    const remote = cloudData && typeof cloudData === "object" ? cloudData : {};
    const merged = { ...local, ...remote };
    merged.xp = Math.max(Number(local.xp) || 0, Number(remote.xp) || 0);
    merged.done = [...new Set([...(local.done || []), ...(remote.done || [])])];
    merged.attempts = Math.max(Number(local.attempts) || 0, Number(remote.attempts) || 0);
    merged.correct = Math.max(Number(local.correct) || 0, Number(remote.correct) || 0);
    merged.streak = Math.max(Number(local.streak) || 0, Number(remote.streak) || 0);
    merged.lastDate = (local.lastDate || "") > (remote.lastDate || "") ? local.lastDate : (remote.lastDate || local.lastDate || "");
    const activityKey = a => [a.date, a.action, a.xp].join("|");
    merged.activity = [...new Map([...(local.activity || []), ...(remote.activity || [])].map(a => [activityKey(a), a])).values()]
      .sort((a,b) => (b.date || "").localeCompare(a.date || "")).slice(0, 500);
    const localDaily = local.dailyDate || "";
    const remoteDaily = remote.dailyDate || "";
    if (localDaily > remoteDaily) { merged.dailyDate = local.dailyDate; merged.dailyXP = local.dailyXP || 0; }
    else if (remoteDaily > localDaily) { merged.dailyDate = remote.dailyDate; merged.dailyXP = remote.dailyXP || 0; }
    else { merged.dailyDate = localDaily; merged.dailyXP = Math.max(local.dailyXP || 0, remote.dailyXP || 0); }
    merged.reviewCards = { ...(local.reviewCards || {}), ...(remote.reviewCards || {}) };
    for (const key of Object.keys(local.reviewCards || {})) {
      const a = local.reviewCards[key], b = (remote.reviewCards || {})[key];
      if (!b || (a.lastReviewed || 0) > (b.lastReviewed || 0)) merged.reviewCards[key] = a;
    }
    const unique = items => [...new Map(items.map(x => [JSON.stringify(x), x])).values()];
    merged.examHistory = unique([...(local.examHistory || []), ...(remote.examHistory || [])]).slice(0, 50);
    merged.mistakes = unique([...(local.mistakes || []), ...(remote.mistakes || [])]).slice(0, 200);
    merged.skillStats = { ...(local.skillStats || {}), ...(remote.skillStats || {}) };
    for (const key of Object.keys(local.skillStats || {})) {
      const a = local.skillStats[key], b = (remote.skillStats || {})[key];
      if (!b) merged.skillStats[key] = a;
      else merged.skillStats[key] = { total: Math.max(a.total || 0, b.total || 0), correct: Math.max(a.correct || 0, b.correct || 0) };
    }
    merged.kanjiWriteStats = { ...(local.kanjiWriteStats || {}), ...(remote.kanjiWriteStats || {}) };
    for (const key of Object.keys(local.kanjiWriteStats || {})) {
      const a = local.kanjiWriteStats[key], b = (remote.kanjiWriteStats || {})[key];
      if (!b || (a.count || 0) > (b.count || 0)) merged.kanjiWriteStats[key] = a;
    }
    return merged;
  }

  function refreshApp() {
    try {
      renderLessons();
      renderStats();
      renderReviewHome();
      renderWeakTopics();
      if (typeof renderKanjiWriter === "function" && document.querySelector("#page-writing.active")) renderKanjiWriter();
    } catch (error) {
      console.warn("N5 Quest UI refresh after cloud sync:", error);
    }
  }

  async function saveCloudProgress() {
    if (!currentUser || !window.state) return;
    if (syncing) { queued = true; return; }
    syncing = true;
    try {
      const payload = {
        user_id: currentUser.id,
        data: JSON.parse(JSON.stringify(state)),
        updated_at: new Date().toISOString()
      };
      const { error } = await client.from(TABLE).upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
      setStatus("Синхронизировано с облаком · " + new Date().toLocaleTimeString());
    } catch (error) {
      console.error("N5 Quest cloud save failed:", error);
      setStatus("Не удалось синхронизировать. Локальный прогресс сохранён; попробуем ещё раз позже.");
    } finally {
      syncing = false;
      if (queued) { queued = false; saveCloudProgress(); }
    }
  }

  function scheduleCloudSave() {
    if (!currentUser) return;
    clearTimeout(syncTimer);
    setStatus("Есть несохранённые изменения…");
    syncTimer = setTimeout(saveCloudProgress, 700);
  }

  const originalSave = window.save;
  if (typeof originalSave === "function") {
    window.save = function () {
      originalSave();
      scheduleCloudSave();
    };
  }

  async function loadCloudProgress(user) {
    currentUser = user;
    if (googleBtn) googleBtn.hidden = true;
    if (logoutBtn) logoutBtn.hidden = false;
    setStatus("Загружаем твой прогресс из облака…");
    try {
      const { data, error } = await client.from(TABLE).select("data").eq("user_id", user.id).maybeSingle();
      if (error) throw error;
      const localState = JSON.parse(localStorage.getItem("n5quest") || "{}");
      if (data && data.data) {
        const merged = mergeProgress(localState, data.data);
        localStorage.setItem("n5quest", JSON.stringify(merged));
        state = merged;
        refreshApp();
        setStatus("Прогресс загружен и объединён с данными этого устройства.");
        await saveCloudProgress();
      } else {
        await saveCloudProgress();
        setStatus("Первое облачное сохранение создано.");
      }
    } catch (error) {
      console.error("N5 Quest cloud load failed:", error);
      setStatus("Ошибка облачной загрузки. Локальный прогресс не удалён.");
    }
  }

  async function signInWithGoogle() {
    setStatus("Открой настройки Supabase и включи Google Provider, затем повтори вход.");
    if (!GOOGLE_OAUTH_ENABLED) return;
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin }
    });
    if (error) setStatus("Не удалось начать вход через Google: " + error.message);
  }

  if (googleBtn) {
    googleBtn.disabled = !GOOGLE_OAUTH_ENABLED;
    googleBtn.hidden = GOOGLE_OAUTH_ENABLED;
    googleBtn.addEventListener("click", signInWithGoogle);
  }
  if (logoutBtn) logoutBtn.addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) { setStatus("Не удалось выйти: " + error.message); return; }
    currentUser = null;
    logoutBtn.hidden = true;
    if (googleBtn) googleBtn.hidden = !GOOGLE_OAUTH_ENABLED;
    setStatus("Вы вышли. Прогресс остаётся на этом устройстве.");
  });

  client.auth.onAuthStateChange((event, session) => {
    if (session && session.user) {
      setTimeout(() => loadCloudProgress(session.user), 0);
    } else if (event === "SIGNED_OUT") {
      currentUser = null;
      setStatus("Локальный режим. Для облачной синхронизации потребуется вход.");
    }
  });
  client.auth.getSession().then(({ data, error }) => {
    if (error) setStatus("Не удалось проверить сессию Supabase.");
    else if (data.session?.user) loadCloudProgress(data.session.user);
    else setStatus("База подключена. Google-вход пока отложен; прогресс хранится локально.");
  });

  window.n5QuestCloud = {
    getClient: () => client,
    syncNow: saveCloudProgress,
    getUser: () => currentUser
  };
})();