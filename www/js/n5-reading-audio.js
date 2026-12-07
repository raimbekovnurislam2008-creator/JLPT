/* Each displayed kanji reading has its own audio button. No external links in lessons. */
(function(){"use strict";
const copy={ru:{listen:"Послушать",recorded:"Запись носителя",synthetic:"Системный голос",credits:"Источники озвучивания",note:"Записи азбук: FUN Japanese Learning, CC BY 4.0. Записи слов: WaniKani и Tofugu, CC BY-SA 4.0. Дополнительные слова: Kanji Alive; предложения: Tokyo University of Foreign Studies (TUFS), CC BY 4.0. Записи используются без изменений. Другие фразы озвучивает системный голос."},en:{listen:"Listen",recorded:"Native recording",synthetic:"Device voice",credits:"Audio credits",note:"Kana: FUN Japanese Learning, CC BY 4.0. Vocabulary: WaniKani and Tofugu, CC BY-SA 4.0. Additional words: Kanji Alive; sentences: Tokyo University of Foreign Studies (TUFS), CC BY 4.0. Recordings are unmodified. Other phrases use the device voice."},ja:{listen:"聞く",recorded:"音声録音",synthetic:"端末の音声",credits:"音声クレジット",note:"仮名：FUN Japanese Learning、CC BY 4.0。単語：WaniKani・Tofugu、CC BY-SA 4.0。追加単語：Kanji Alive、例文：東京外国語大学（TUFS）、CC BY 4.0。録音は無改変です。その他の文は端末の音声を使います。"}};
const locale=()=>copy[document.querySelector("#language")?.value]||copy.ru;
function mount(host,word,reading){
 if(!host)return;host.replaceChildren();const t=locale();
 for(const item of window.n5QuestWordAudio?.list(word,reading)||[]){
  const b=document.createElement("button"),icon=document.createElement("img"),label=document.createElement("span");
  b.type="button";b.className="secondary n5-reading-sound";b.setAttribute("aria-label",t.listen+" "+item.reading);b.title=(item.recorded||window.n5QuestRecordedAudio?.lookup(word,item.reading))?t.recorded:t.synthetic;
  icon.src="assets/icons/volume.svg";icon.alt="";icon.width=18;icon.height=18;label.lang="ja";label.textContent=item.reading;b.append(icon,label);
  b.addEventListener("click",()=>speak(word,item.reading));host.append(b);
 }
}
function credits(){
 const parent=document.querySelector("#profileLanguageTitle")?.closest(".profile-settings-card");if(!parent)return;
 let details=document.querySelector("#n5AudioCredits");if(!details){details=document.createElement("details");details.id="n5AudioCredits";details.append(document.createElement("summary"),document.createElement("p"));parent.append(details);}
 const t=locale();details.querySelector("summary").textContent=t.credits;details.querySelector("p").textContent=t.note;
}
window.n5QuestReadingAudio={mount,credits};
if(typeof document!=="undefined"){document.querySelector("#language")?.addEventListener("change",credits);credits();}
})();
