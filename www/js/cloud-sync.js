/* N5 Quest Stage 5 — Supabase cloud progress sync
   The publishable key is intended for browser use. Row Level Security
   must remain enabled on public.n5_user_data.
*/
(() => {
  "use strict";

  const SUPABASE_URL = "https://jmnfmgdlmabqzmsukqgm.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_F3f00Q3h0WTX7RsHgpyEUw_mNSQUe1j";
  // Google OAuth is intentionally not enabled. This release only supports email + password.
  const TABLE = "n5_user_data";

  const style = document.createElement("style");
  style.textContent = `
    .cloud-panel{display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 22px;padding:15px 18px;background:#fff;border:1px solid #e9e7f0;border-radius:15px}
    .cloud-copy{min-width:0}.cloud-title{font-size:13px;font-weight:800;margin:0 0 4px;color:#24243a}.cloud-status{font-size:11px;color:#85849a;line-height:1.5}
    .cloud-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.cloud-btn{border:0;border-radius:9px;padding:10px 13px;background:#7161c5;color:#fff;font:700 11px Manrope,sans-serif;cursor:pointer}
    .cloud-account{font-size:11px;font-weight:700;color:#554a7e;overflow-wrap:anywhere}
    .auth-dialog{border:1px solid #e4daf8;border-radius:18px;box-shadow:0 20px 75px #24134440;padding:24px;width:min(440px,calc(100vw - 32px));max-height:90vh;overflow:auto;background:#fff;color:#302844}
    .auth-dialog::backdrop{background:#160e31aa;backdrop-filter:blur(5px)}
    .auth-dialog h2{margin:0 0 7px;font-size:22px}.auth-dialog p{font-size:12px;color:#655e75;line-height:1.6}
    .auth-dialog label{display:block;font-size:12px;font-weight:700;margin-top:14px}.auth-dialog input{display:block;width:100%;box-sizing:border-box;margin-top:6px;border:1px solid #d7cfee;border-radius:10px;padding:12px;font:inherit;background:#fff;color:#302844}
    .auth-dialog .auth-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:18px}
    .auth-dialog .auth-message{min-height:20px;font-size:12px;margin-top:10px;color:#4c4379;overflow-wrap:anywhere}
    .auth-dialog .auth-close{float:right;border:0;background:#f4effc;border-radius:8px;padding:6px 10px;cursor:pointer}
    .auth-dialog .auth-link{border:0;background:none;color:#7050b2;font-size:12px;text-decoration:underline;cursor:pointer}
    .auth-dialog .auth-submit{flex:1;min-width:120px}
    .auth-dialog button:disabled{opacity:.55;cursor:wait}
    .cloud-btn:disabled{opacity:.55;cursor:not-allowed}.cloud-btn.secondary{background:#efedf4;color:#514b69}
    @media(max-width:680px){.cloud-panel{align-items:flex-start;flex-direction:column}.cloud-actions{width:100%}.cloud-btn{flex:1}}
  `;
  document.head.appendChild(style);

  const authText = {
    ru: {login:"Войти / Регистрация",title:"Вход в N5 Quest",desc:"Сохраняй прогресс на разных устройствах.",email:"Email",password:"Пароль (минимум 6 символов)",signin:"Войти",signup:"Регистрация",toSignup:"Создать аккаунт",toSignin:"Уже есть аккаунт? Войти",reset:"Забыли пароль?",sendReset:"Отправить ссылку",resetMode:"Восстановление пароля",updateMode:"Новый пароль",updateDesc:"Укажи новый пароль для аккаунта.",updateSubmit:"Сохранить пароль",updateDone:"Пароль обновлён. Теперь ты можешь войти.",resetDesc:"Мы отправим ссылку на почту.",confirm:"Проверь почту и подтверди аккаунт, затем войди.",resetSent:"Если аккаунт существует, письмо с инструкцией отправлено.",busy:"Отправляем…",signedOut:"Локальный режим. Войди, чтобы включить синхронизацию.",passwordHint:"Используй не менее 6 символов.",signedIn:"Выполнен вход: ",error:"Не удалось выполнить запрос. Попробуй ещё раз."},
    en: {login:"Sign in / Sign up",title:"Sign in to N5 Quest",desc:"Sync your learning progress across devices.",email:"Email",password:"Password (at least 6 characters)",signin:"Sign in",signup:"Sign up",toSignup:"Create an account",toSignin:"Have an account? Sign in",reset:"Forgot password?",sendReset:"Send reset link",resetMode:"Reset password",updateMode:"New password",updateDesc:"Set a new account password.",updateSubmit:"Save password",updateDone:"Password updated. You can sign in now.",resetDesc:"We'll email you a recovery link.",confirm:"Check your email to confirm your account, then sign in.",resetSent:"If the account exists, recovery instructions have been sent.",busy:"Sending…",signedOut:"Local mode. Sign in to enable cloud sync.",passwordHint:"Use at least 6 characters.",signedIn:"Signed in: ",error:"Request failed. Please try again."},
    ja: {login:"ログイン / 新規登録",title:"N5 Quest にログイン",desc:"学習進捗を端末間で同期します。",email:"メールアドレス",password:"パスワード（6文字以上）",signin:"ログイン",signup:"新規登録",toSignup:"アカウントを作成",toSignin:"ログインはこちら",reset:"パスワードを忘れた場合",sendReset:"再設定メールを送信",resetMode:"パスワード再設定",updateMode:"新しいパスワード",updateDesc:"新しいパスワードを入力してください。",updateSubmit:"パスワードを保存",updateDone:"パスワードを更新しました。ログインできます。",resetDesc:"再設定リンクをメールで送ります。",confirm:"確認メールをご確認後、ログインしてください。",resetSent:"アカウントが存在する場合、メールを送信しました。",busy:"送信中…",signedOut:"ローカルモード。同期にはログインしてください。",passwordHint:"6文字以上入力してください。",signedIn:"ログイン中: ",error:"リクエストに失敗しました。"}
  };
  const authLanguage = () => {
    const value = document.getElementById("language")?.value || "ru";
    return authText[value] ? value : "ru";
  };
  const t = () => authText[authLanguage()];
  const cloudText = {
    ru: {title:"Облачное сохранение", logout:"Выйти", close:"Закрыть", checking:"Проверяем подключение…", offline:"Облако недоступно. Прогресс хранится на этом устройстве.", synced:"Синхронизировано с облаком", syncError:"Синхронизация не удалась. Прогресс сохранён на устройстве.", pending:"Сохраняем изменения…", profileError:"Не удалось открыть локальный профиль.", loading:"Загружаем прогресс из облака…", loaded:"Прогресс загружен из облака.", loadError:"Не удалось загрузить облачный прогресс. Локальный прогресс сохранён.", logoutError:"Не удалось выйти. Попробуй ещё раз.", signedOut:"Ты вышел из аккаунта. Прогресс хранится на устройстве.", sessionError:"Не удалось проверить сеанс. Прогресс хранится на устройстве.", unconfirmed:"Подтверди почту по ссылке из письма."},
    en: {title:"Cloud save", logout:"Sign out", close:"Close", checking:"Checking connection…", offline:"Cloud is unavailable. Progress is stored on this device.", synced:"Synced to cloud", syncError:"Sync failed. Progress is saved on this device.", pending:"Saving changes…", profileError:"Could not open the local profile.", loading:"Loading progress from the cloud…", loaded:"Progress loaded from the cloud.", loadError:"Could not load cloud progress. Local progress is saved.", logoutError:"Could not sign out. Please try again.", signedOut:"Signed out. Progress is stored on this device.", sessionError:"Could not check the session. Progress is stored on this device.", unconfirmed:"Confirm your email using the link in your inbox."},
    ja: {title:"クラウド保存", logout:"ログアウト", close:"閉じる", checking:"接続を確認中…", offline:"クラウドに接続できません。進捗は端末に保存されます。", synced:"クラウドと同期済み", syncError:"同期できませんでした。進捗は端末に保存されています。", pending:"変更を保存中…", profileError:"端末の学習データを開けませんでした。", loading:"クラウドから進捗を読み込み中…", loaded:"クラウドから進捗を読み込みました。", loadError:"クラウドから読み込めませんでした。端末の進捗は保存されています。", logoutError:"ログアウトできませんでした。もう一度お試しください。", signedOut:"ログアウトしました。進捗は端末に保存されています。", sessionError:"ログイン状態を確認できませんでした。進捗は端末に保存されています。", unconfirmed:"メールのリンクからアドレスを確認してください。"}
  };
  const panel = document.createElement("section");
  panel.className = "cloud-panel";
  panel.innerHTML = `
    <div class="cloud-copy">
      <div class="cloud-title">Облачное сохранение N5 Quest</div>
      <div class="cloud-status" id="cloudStatus" aria-live="polite">Проверяем подключение…</div>
    </div>
    <div class="cloud-actions">
      <span class="cloud-account" id="cloudAccount" hidden></span>
      <button class="cloud-btn" id="cloudLoginBtn" type="button">Войти / Регистрация</button>
      <button class="cloud-btn secondary" id="cloudLogoutBtn" type="button" hidden>Выйти</button>
    </div>`;
  const accountHost = document.querySelector("#profileCloudHost");
  if (accountHost) accountHost.appendChild(panel);
  else document.querySelector(".topbar")?.insertAdjacentElement("afterend", panel);

  const statusEl = document.getElementById("cloudStatus");
  const loginBtn = document.getElementById("cloudLoginBtn");
  const accountEl = document.getElementById("cloudAccount");
  const logoutBtn = document.getElementById("cloudLogoutBtn");
  let statusKey = "checking";
  let syncedAt = null;
  function renderCloudStatus() {
    const lang = authLanguage();
    const copy = cloudText[lang];
    panel.dataset.cloudState = statusKey;
    panel.querySelector(".cloud-title").textContent = copy.title;
    loginBtn.textContent = t().login;
    logoutBtn.textContent = copy.logout;
    statusEl.textContent = statusKey === "local" ? t().signedOut : copy[statusKey];
    const sidebarStatus = document.getElementById("sideCloudStatus");
    sidebarStatus.textContent = statusEl.textContent;
    if (statusKey === "synced" && syncedAt) {
      statusEl.textContent += " · " + syncedAt.toLocaleTimeString(lang, {hour:"2-digit", minute:"2-digit"});
    }
  }
  function setStatus(key) {
    statusKey = key;
    if (key === "synced") syncedAt = new Date();
    renderCloudStatus();
  }
  document.getElementById("language")?.addEventListener("change", renderCloudStatus);
  renderCloudStatus();

  if (!window.supabase || !window.supabase.createClient) {
    loginBtn.disabled = true;
    setStatus("offline");
    return;
  }

  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

  // Email + password authentication. Google OAuth intentionally remains disabled.
  const authDialog = document.createElement("dialog");
  authDialog.className = "auth-dialog";
  authDialog.setAttribute("aria-labelledby", "authTitle");
  authDialog.setAttribute("aria-describedby", "authDescription");
  authDialog.innerHTML = `
    <button type="button" class="auth-close" id="authClose" aria-label="Close">✕</button>
    <h2 id="authTitle">Вход в N5 Quest</h2>
    <p id="authDescription">Сохраняй прогресс на разных устройствах.</p>
    <form id="authForm">
      <label for="authEmail" id="authEmailLabel">Email</label>
      <input id="authEmail" type="email" autocomplete="email" maxlength="254" required>
      <label for="authPassword" id="authPasswordLabel">Пароль (минимум 6 символов)</label>
      <input id="authPassword" type="password" autocomplete="current-password" minlength="6" required>
      <div class="auth-row">
        <button type="submit" class="cloud-btn auth-submit" id="authSubmit">Войти</button>
        <button type="button" class="auth-link" id="authMode">Создать аккаунт</button>
      </div>
      <button type="button" class="auth-link" id="authReset">Забыли пароль?</button>
      <div class="auth-message" id="authMessage" role="status" aria-live="polite"></div>
    </form>`;
  document.body.appendChild(authDialog);
  const authForm = authDialog.querySelector("#authForm");
  const authEmail = authDialog.querySelector("#authEmail");
  const authPassword = authDialog.querySelector("#authPassword");
  const authSubmit = authDialog.querySelector("#authSubmit");
  const authMessage = authDialog.querySelector("#authMessage");
  let authMode = "signin";
  // Native Android cannot receive an https://localhost email link without a verified app link.
  // Use Supabase's configured Site URL until Android deep-link callbacks are implemented.
  const safeRedirectUrl = () => (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) ? undefined : /^https?:$/.test(location.protocol) ? location.origin + location.pathname : undefined;
  function renderAuthForm() {
    authDialog.dataset.authMode = authMode;
    const x = t();
    authDialog.querySelector("#authClose").setAttribute("aria-label", cloudText[authLanguage()].close);
    authDialog.querySelector("#authTitle").textContent = authMode === "reset" ? x.resetMode : authMode === "update" ? x.updateMode : authMode === "signup" ? x.signup : x.title;
    authDialog.querySelector("#authDescription").textContent = authMode === "reset" ? x.resetDesc : authMode === "update" ? x.updateDesc : x.desc;
    authDialog.querySelector("#authEmailLabel").textContent = x.email;
    authDialog.querySelector("#authPasswordLabel").textContent = x.password;
    authPassword.hidden = authMode === "reset";
    authDialog.querySelector("#authPasswordLabel").hidden = authMode === "reset";
    authPassword.required = authMode !== "reset";
    authEmail.hidden = authMode === "update";
    authDialog.querySelector("#authEmailLabel").hidden = authMode === "update";
    authEmail.required = authMode !== "update";
    authPassword.autocomplete = ["signup", "update"].includes(authMode) ? "new-password" : "current-password";
    authSubmit.textContent = authMode === "reset" ? x.sendReset : authMode === "update" ? x.updateSubmit : authMode === "signup" ? x.signup : x.signin;
    authDialog.querySelector("#authMode").textContent = authMode === "signin" ? x.toSignup : x.toSignin;
    authDialog.querySelector("#authMode").hidden = authMode === "update";
    authDialog.querySelector("#authReset").hidden = authMode === "reset" || authMode === "update";
    authDialog.querySelector("#authReset").textContent = x.reset;
  }
  document.getElementById("language")?.addEventListener("change", renderAuthForm);
  loginBtn.addEventListener("click", () => { authMode = "signin"; authMessage.textContent = ""; authPassword.value = ""; renderAuthForm(); authDialog.showModal(); });
  authDialog.querySelector("#authClose").addEventListener("click", () => authDialog.close());
  authDialog.querySelector("#authMode").addEventListener("click", () => {
    authMode = authMode === "signin" ? "signup" : "signin";
    authMessage.textContent = "";
    renderAuthForm();
  });
  authDialog.querySelector("#authReset").addEventListener("click", () => {
    authMode = "reset"; authMessage.textContent = ""; renderAuthForm();
  });
  authForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const x = t(), email = authEmail.value.trim(), password = authPassword.value;
    if (authMode !== "reset" && password.length < 6) { authMessage.textContent = x.passwordHint; return; }
    authSubmit.disabled = true; authMessage.textContent = x.busy;
    try {
      let result;
      if (authMode === "update") {
        result = await client.auth.updateUser({ password });
        if (!result.error) { authPassword.value = ""; authMessage.textContent = x.updateDone; authMode = "signin"; renderAuthForm(); }
      } else if (authMode === "reset") {
        const redirectTo = safeRedirectUrl();
        result = await client.auth.resetPasswordForEmail(email, redirectTo ? { redirectTo } : {});
        if (!result.error) authMessage.textContent = x.resetSent;
      } else if (authMode === "signup") {
        const emailRedirectTo = safeRedirectUrl();
        result = await client.auth.signUp({ email, password, options: emailRedirectTo ? { emailRedirectTo } : {} });
        if (!result.error) {
          authPassword.value = "";
          if (result.data?.session) authDialog.close();
          else authMessage.textContent = x.confirm;
        }
      } else {
        result = await client.auth.signInWithPassword({ email, password });
        if (!result.error) { authPassword.value = ""; authDialog.close(); }
      }
      if (result?.error) authMessage.textContent = result.error.code === "email_not_confirmed" ? cloudText[authLanguage()].unconfirmed : x.error;
    } catch (error) {
      console.error("N5 Quest email authentication failed", error);
      authMessage.textContent = x.error;
    } finally {
      authSubmit.disabled = false;
    }
  });
  renderAuthForm();

  let currentUser = null;
  let loadedFor = null;
  let syncTimer = null;
  let syncing = false;
  let queued = false;

  function mergeProgress(localData, cloudData) {
    const local = localData && typeof localData === "object" ? localData : {};
    const remote = cloudData && typeof cloudData === "object" ? cloudData : {};
    const merged = { ...local, ...remote };
    if(local.sakuraShop||remote.sakuraShop)merged.sakuraShop=window.n5QuestSakuraShop?.merge(local.sakuraShop,remote.sakuraShop)||local.sakuraShop||remote.sakuraShop;
    if(local.profileStudio||remote.profileStudio)merged.profileStudio=window.n5QuestProfileStudio?.merge(local.profileStudio,remote.profileStudio)||local.profileStudio||remote.profileStudio;
    if(local.dictionaryPrefs||remote.dictionaryPrefs)merged.dictionaryPrefs=window.n5QuestDictionary?.merge(local.dictionaryPrefs,remote.dictionaryPrefs)||local.dictionaryPrefs||remote.dictionaryPrefs;
    if(local.studyAnalytics||remote.studyAnalytics)merged.studyAnalytics=window.n5QuestAnalytics?.merge(local.studyAnalytics,remote.studyAnalytics)||local.studyAnalytics||remote.studyAnalytics;
    if(local.challenges||remote.challenges)merged.challenges=window.n5QuestChallenges?.merge(local.challenges,remote.challenges)||local.challenges||remote.challenges;
    if(local.companion||remote.companion)merged.companion=window.n5QuestKitsune?.merge(local.companion,remote.companion)||((Number(local.companion?.updatedAt)||0)>=(Number(remote.companion?.updatedAt)||0)?local.companion:remote.companion);
    if(local.dialogueBest||remote.dialogueBest){
      merged.dialogueBest=window.n5QuestConversations?.mergeBest(local.dialogueBest,remote.dialogueBest)||{...local.dialogueBest,...remote.dialogueBest};
    }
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
    // App-open dates are distinct from study/Xp dates. Merge by calendar day;
    // never infer missing historical visits from lesson or activity events.
    const realDay=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&
      (()=>{const [y,m,d]=s.split("-").map(Number);
        const day=new Date(y,m-1,d,12);
        return y>=2000&&y<=9999&&day.getFullYear()===y&&day.getMonth()===m-1&&day.getDate()===d;
      })();
    const localVisits=Array.isArray(local.visitDays)?local.visitDays:[];
    const remoteVisits=Array.isArray(remote.visitDays)?remote.visitDays:[];
    merged.visitDays=[...new Set([...localVisits,...remoteVisits].filter(realDay))].sort().slice(-5000);
    merged.visitTrackingStart=[local.visitTrackingStart,remote.visitTrackingStart,merged.visitDays[0]]
      .filter(realDay).sort()[0]||"";
    // Latest saved exam-plan preferences win; preserve older clients without this field.
    if(local.examPlan||remote.examPlan)merged.examPlan=window.n5QuestIntensive?.mergeSettings(local.examPlan,remote.examPlan)||((Number(local.examPlan?.updatedAt)||0)>=(Number(remote.examPlan?.updatedAt)||0)?local.examPlan:remote.examPlan);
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
    // Preserve answered-question novelty across devices; the lists are bounded
    // and contain opaque local hashes, not question text or personal details.
    const skills=["vocab","kanji","grammar","reading","listening"];
    merged.seenQuestions=Object.fromEntries(skills.map(skill=>{
      const localIds=Array.isArray(local.seenQuestions?.[skill])?local.seenQuestions[skill]:[];
      const remoteIds=Array.isArray(remote.seenQuestions?.[skill])?remote.seenQuestions[skill]:[];
      return [skill,[...new Set([...localIds,...remoteIds].filter(x=>typeof x==="string"&&x.length<40))].slice(-1200)];
    }));
    merged.kanjiWriteStats = { ...(local.kanjiWriteStats || {}), ...(remote.kanjiWriteStats || {}) };
    for (const key of Object.keys(local.kanjiWriteStats || {})) {
      const a = local.kanjiWriteStats[key], b = (remote.kanjiWriteStats || {})[key];
      if (!b || (a.count || 0) > (b.count || 0)) merged.kanjiWriteStats[key] = a;
    }
    const a=local.stage7||{},b=remote.stage7||{};
    const union=(x,y)=>[...new Set([...(Array.isArray(x)?x:[]),...(Array.isArray(y)?y:[])])];
    merged.stage7={...a,...b,
      kanaDone:union(a.kanaDone,b.kanaDone),
      sentenceDone:union(a.sentenceDone,b.sentenceDone),
      awards:union(a.awards,b.awards)
    };
    // Editable profile settings: the most recently saved profile wins, instead of
    // cloud values overwriting local edits on login (or vice versa).
    const localPersonal = local.personalization && typeof local.personalization === "object" ? local.personalization : null;
    const remotePersonal = remote.personalization && typeof remote.personalization === "object" ? remote.personalization : null;
    const updated = item => Number.isFinite(Number(item?.updatedAt)) ? Number(item.updatedAt) : 0;
    if(localPersonal || remotePersonal) {
      merged.personalization = updated(localPersonal) >= updated(remotePersonal)
        ? (localPersonal || remotePersonal) : remotePersonal;
    }
    return merged;
  }

  function refreshApp() {
    try {
      renderLessons();
      window.n5QuestStage7?.mountCourse();
      renderStats();
      window.n5QuestPersonalization?.render();
      window.n5QuestProfileStudioUI?.apply();window.n5QuestProfileStudioUI?.mount();window.n5QuestDictionaryUI?.render();window.n5QuestSakuraShopUI?.render();
      renderReviewHome();
      renderWeakTopics();
      if (typeof renderKanjiWriter === "function" && document.querySelector("#page-writing.active")) renderKanjiWriter();
    } catch (error) {
      console.warn("N5 Quest UI refresh after cloud sync:", error);
    }
  }

  async function saveCloudProgress() {
    if (!currentUser) return;
    if (syncing) { queued = true; return; }
    syncing = true;
    const userId = currentUser.id;
    try {
      const payload = {
        user_id: userId,
        data: JSON.parse(JSON.stringify(state)),
        updated_at: new Date().toISOString()
      };
      const { error } = await client.from(TABLE).upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
      if (currentUser?.id === userId) setStatus("synced");
    } catch (error) {
      console.error("N5 Quest cloud save failed:", error);
      if (currentUser?.id === userId) setStatus("syncError");
    } finally {
      syncing = false;
      if (queued) { queued = false; saveCloudProgress(); }
    }
  }

  function scheduleCloudSave() {
    if (!currentUser) return;
    clearTimeout(syncTimer);
    setStatus("pending");
    syncTimer = setTimeout(saveCloudProgress, 700);
  }

  const originalSave = window.save;
  if (typeof originalSave === "function") {
    window.save = function () {
      const result=originalSave();
      if(result!==false)scheduleCloudSave();
      return result;
    };
  }

  // Keep separate local profiles when different accounts use one browser.
  // The original n5quest key remains the active profile for legacy app code.
  function switchLocalProfile(userId) {
    const ownerKey = "n5quest-active-user";
    const previousOwner = localStorage.getItem(ownerKey);
    if (previousOwner && previousOwner !== userId) {
      const previous = localStorage.getItem("n5quest");
      if (previous) localStorage.setItem("n5quest-user-" + previousOwner, previous);
      const saved = localStorage.getItem("n5quest-user-" + userId);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (!parsed || !Array.isArray(parsed.done)) throw new Error("Invalid local profile");
          state = parsed;
        } catch { defaults(); }
      } else {
        defaults();
      }
      localStorage.setItem("n5quest", JSON.stringify(state));
      refreshApp();
    }
    // The first authenticated account claims any existing anonymous local progress.
    localStorage.setItem(ownerKey, userId);
  }

  async function loadCloudProgress(user) {
    if (loadedFor === user.id) return;
    try { switchLocalProfile(user.id); } catch (error) {
      console.error("N5 Quest local profile switch failed:", error);
      setStatus("profileError");
      return;
    }
    currentUser = user;
    loadedFor = user.id;
    if (loginBtn) loginBtn.hidden = true;
    if (accountEl) { accountEl.textContent = user.email || ""; accountEl.hidden = false; }
    if (logoutBtn) logoutBtn.hidden = false;
    setStatus("loading");
    try {
      const { data, error } = await client.from(TABLE).select("data").eq("user_id", user.id).maybeSingle();
      if (currentUser?.id !== user.id) return;
      if (error) throw error;
      const localState = JSON.parse(localStorage.getItem("n5quest") || "{}");
      if (data && data.data) {
        const merged = mergeProgress(localState, data.data);
        localStorage.setItem("n5quest", JSON.stringify(merged));
        state = merged;
        refreshApp();
        setStatus("loaded");
        await saveCloudProgress();
      } else {
        await saveCloudProgress();
      }
    } catch (error) {
      if (currentUser?.id !== user.id) return;
      loadedFor = null;
      console.error("N5 Quest cloud load failed:", error);
      setStatus("loadError");
    }
  }

  if (logoutBtn) logoutBtn.addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) { setStatus("logoutError"); return; }
    currentUser = null;
    logoutBtn.hidden = true;
    loadedFor = null;
    loginBtn.hidden = false;
    accountEl.hidden = true;
    setStatus("signedOut");
  });

  client.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      authMode = "update";
      authMessage.textContent = "";
      renderAuthForm();
      if (!authDialog.open) authDialog.showModal();
    }
    if (session && session.user) {
      setTimeout(() => loadCloudProgress(session.user), 0);
    } else if (event === "SIGNED_OUT") {
      currentUser = null;
      loadedFor = null;
      loginBtn.hidden = false;
      accountEl.hidden = true;
      logoutBtn.hidden = true;
      setStatus("local");
    }
  });
  client.auth.getSession().then(({ data, error }) => {
    if (error) setStatus("sessionError");
    else if (data.session?.user) loadCloudProgress(data.session.user);
    else setStatus("local");
  });

  window.n5QuestCloud = {
    getClient: () => client,
    syncNow: saveCloudProgress,
    getUser: () => currentUser
  };
})();