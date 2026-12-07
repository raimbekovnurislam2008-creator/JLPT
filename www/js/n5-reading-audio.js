/* Each displayed kanji reading has its own audio button. No external links in lessons. */
(function(){"use strict";
const copy={ru:{listen:"Послушать",recorded:"Запись носителя",synthetic:"Системный голос",credits:"Источники озвучивания",note:"Записи азбук: FUN Japanese Learning, CC BY 4.0. Записи слов: WaniKani и Tofugu, CC BY-SA 4.0. Записи используются без изменений. Дополнительные слова и диалоги: синтез VOICEVOX:四国めたん и VOICEVOX:ずんだもん. Если файла нет, используется системный голос."},en:{listen:"Listen",recorded:"Native recording",synthetic:"Device voice",credits:"Audio credits",note:"Kana: FUN Japanese Learning, CC BY 4.0. Vocabulary: WaniKani and Tofugu, CC BY-SA 4.0. Recordings are unmodified. Additional words and dialogues: synthetic speech by VOICEVOX:四国めたん and VOICEVOX:ずんだもん. The device voice is the fallback."},ja:{listen:"聞く",recorded:"音声録音",synthetic:"端末の音声",credits:"音声クレジット",note:"仮名：FUN Japanese Learning、CC BY 4.0。単語：WaniKani・Tofugu、CC BY-SA 4.0。録音は無改変です。追加の単語と会話は合成音声 VOICEVOX:四国めたん・VOICEVOX:ずんだもん。音声ファイルがない場合は端末の音声を使います。"}};
const locale=()=>copy[document.querySelector("#language")?.value]||copy.ru;
function mount(host,word,reading){
 if(!host)return;host.replaceChildren();const t=locale();
 for(const item of window.n5QuestWordAudio?.list(word,reading)||[]){
  const b=document.createElement("button"),icon=document.createElement("img"),label=document.createElement("span");
  b.type="button";b.className="secondary n5-reading-sound";b.setAttribute("aria-label",t.listen+" "+item.reading);b.title=item.recorded?t.recorded:window.n5QuestNeuralAudio?.find(word,item.reading)?"VOICEVOX":t.synthetic;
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
