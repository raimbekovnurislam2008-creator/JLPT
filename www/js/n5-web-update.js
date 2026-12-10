/* Browser/PWA-only update status. Never force activation or clear progress. */
(function(){"use strict";
const native=window.Capacitor?.isNativePlatform?.()===true;
if(native)return;
const host=document.getElementById("profileUpdateHost");if(!host)return;
const copy={
ru:{title:"Обновление веб-версии",check:"Проверить обновления",idle:"Веб-версия обновляется без APK. Проверка не прерывает обучение.",busy:"Проверяем обновления…",ready:"Обновление готово. Закончи занятие, закрой все вкладки N5 Quest и открой приложение снова.",installing:"Загружаются файлы обновления.",current:"Новых файлов обновления не обнаружено.",offline:"Нет сети. Сохранённые материалы остаются доступны.",unsupported:"Для обновления нужен HTTPS или localhost и браузер с поддержкой PWA.",error:"Не удалось проверить обновление. Попробуй ещё раз."},
en:{title:"Web app updates",check:"Check for updates",idle:"The web app updates without an APK. Checking does not interrupt study.",busy:"Checking for updates…",ready:"Update ready. Finish studying, close every N5 Quest tab and reopen the app.",installing:"Downloading update files.",current:"No new update files found.",offline:"Offline. Previously saved materials remain available.",unsupported:"Updates require HTTPS or localhost and a PWA-capable browser.",error:"Could not check for updates. Try again."},
ja:{title:"ウェブ版の更新",check:"更新を確認",idle:"APK は不要です。学習を中断せずに更新を確認できます。",busy:"更新を確認中…",ready:"更新の準備ができました。学習を終え、すべてのタブを閉じてから再度開いてください。",installing:"更新ファイルを取得中です。",current:"新しい更新ファイルはありません。",offline:"オフラインです。保存済みの教材を利用できます。",unsupported:"HTTPS または localhost と PWA 対応ブラウザが必要です。",error:"更新を確認できませんでした。もう一度お試しください。"}
};
const el=(tag,id,cls)=>{const x=document.createElement(tag);x.id=id;if(cls)x.className=cls;return x;};
const panel=el("div","n5WebUpdatePanel","profile-update-fallback");
const title=el("strong","n5WebUpdateTitle"),note=el("p","n5WebUpdateStatus","profile-web-update-note"),button=el("button","n5WebUpdateCheck","secondary");
note.setAttribute("role","status");note.setAttribute("aria-live","polite");button.type="button";panel.append(title,note,button);host.querySelector(".profile-update-fallback")?.remove();host.append(panel);
const supported=!!navigator.serviceWorker&&window.isSecureContext!==false;
let status=supported?"idle":"unsupported",busy=false,registration=null;const observed=new WeakSet();
function paint(){const t=copy[document.getElementById("language")?.value]||copy.ru;title.textContent=t.title;note.textContent=t[status];note.dataset.state=status;button.textContent=t.check;button.disabled=busy||!supported;button.setAttribute("aria-busy",String(busy));}
function set(next){status=next;paint();}
function watch(reg){if(!reg||observed.has(reg))return;observed.add(reg);const inspect=()=>{const worker=reg.installing;if(!worker)return;if(navigator.serviceWorker.controller)set("installing");worker.addEventListener("statechange",()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller)set("ready");else if(worker.state==="redundant"&&status==="installing")set("error");});};reg.addEventListener("updatefound",inspect);inspect();if(reg.waiting)set("ready");}
async function check(){if(!supported||busy)return;if(!navigator.onLine){set("offline");return;}busy=true;set("busy");try{registration=await navigator.serviceWorker.getRegistration();if(!registration){set("installing");return;}watch(registration);if(registration.waiting){set("ready");return;}await registration.update();set(registration.waiting?"ready":registration.installing?"installing":"current");}catch{set("error");}finally{busy=false;paint();}}
button.addEventListener("click",check);document.getElementById("language")?.addEventListener("change",paint);window.addEventListener("offline",()=>set("offline"));window.addEventListener("online",()=>{if(status==="offline")set("idle");});paint();
if(supported){navigator.serviceWorker.getRegistration().then(reg=>{registration=reg;watch(reg);}).catch(()=>{});navigator.serviceWorker.ready.then(reg=>{registration=reg;watch(reg);if(status==="installing"&&!reg.waiting&&!reg.installing)set("current");}).catch(()=>{});}
})();
