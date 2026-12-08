/* Each displayed kanji reading has its own audio button. No external links in lessons. */
(function(){"use strict";
const copy={ru:{listen:"Послушать",recorded:"Запись носителя",sample:"Запись чтения / пример слова",compound:"Запись слова с этим чтением",synthetic:"Системный голос",credits:"Источники озвучивания",note:"Записи азбук: FUN Japanese Learning, CC BY 4.0. Записи слов: WaniKani и Tofugu, CC BY-SA 4.0. Дополнительные слова и предложения: Kanji Alive и Tokyo University of Foreign Studies (TUFS), CC BY 4.0. Lingua Libre: Higa4 и Fukujinzuke; некоторые записи обработаны Kitsunebi (громкость, тишина, MP3). Лицензии и авторство в manifest.json. Tatoeba: авторство и лицензии указаны для каждой записи. Примеры чтений могут содержать окуригану; другие фразы озвучивает системный голос."},en:{listen:"Listen",recorded:"Native recording",sample:"Recorded reading / word example",compound:"Recorded word containing this reading",synthetic:"Device voice",credits:"Audio credits",note:"Kana: FUN Japanese Learning, CC BY 4.0. Vocabulary: WaniKani and Tofugu, CC BY-SA 4.0. Additional words and sentences: Kanji Alive and Tokyo University of Foreign Studies (TUFS), CC BY 4.0. Lingua Libre: Higa4 / Fukujinzuke; selected recordings adapted by Kitsunebi (loudness, silence, MP3). Per-file credits and licenses in manifest.json. Tatoeba recordings retain individual credits and licenses. Reading examples can include okurigana; other phrases use the device voice."},ja:{listen:"聞く",recorded:"音声録音",sample:"読み方・単語例の録音",compound:"この読み方を含む単語の録音",synthetic:"端末の音声",credits:"音声クレジット",note:"仮名：FUN Japanese Learning、CC BY 4.0。単語：WaniKani・Tofugu、CC BY-SA 4.0。追加単語・例文：Kanji Alive、東京外国語大学（TUFS）、CC BY 4.0。Lingua Libre：Higa4・Fukujinzuke。一部の録音は Kitsunebi により音量・無音部分・MP3 形式を調整。Tatoeba を含む各録音の著作者・ライセンスは manifest.json に記載。読み方の例には送り仮名が含まれることがあります。その他の文は端末の音声を使います。"}};
const locale=()=>copy[document.querySelector("#language")?.value]||copy.ru;
function mount(host,word,reading){
 if(!host)return;host.replaceChildren();const t=locale();
 for(const item of window.n5QuestWordAudio?.list(word,reading)||[]){
  const b=document.createElement("button"),icon=document.createElement("img"),label=document.createElement("span");
  const exact=item.recorded||window.n5QuestRecordedAudio?.lookup(word,item.reading);
  const sample=!exact&&window.n5QuestRecordedAudio?.sample?.(word,item.reading);
  b.type="button";b.className="secondary n5-reading-sound";b.setAttribute("aria-label",t.listen+" "+item.reading);b.title=exact?t.recorded:sample?t.sample+" · "+sample.label:t.synthetic;
  icon.src="assets/icons/volume.svg";icon.alt="";icon.width=18;icon.height=18;label.lang="ja";const hint=window.n5QuestOpenVocabulary?.hint?.(word,item.reading,document.querySelector("#language")?.value||"ru");label.textContent=item.reading+(hint?" · "+hint:"")+(sample&&sample.label!==item.reading?" · "+sample.label:"");b.append(icon,label);
  b.addEventListener("click",()=>{if(sample&&window.n5QuestVoice?.speakReading)void window.n5QuestVoice.speakReading(word,typeof currentVoiceRate==="number"?currentVoiceRate:.95,item.reading);else speak(word,item.reading);});host.append(b);
  const example=window.n5QuestRecordedAudio?.compound?.(word,item.reading);
  if(example){const e=document.createElement("button");e.type="button";e.className="secondary n5-reading-sound";e.title=t.compound+" · "+item.reading;e.setAttribute("aria-label",t.compound+" "+example.word+" "+example.reading);e.lang="ja";e.textContent="♪ "+example.word+"（"+example.reading+"）";e.addEventListener("click",()=>speak(example.word,example.reading));host.append(e);}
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
