/* Study-only hints and cancellable audio repetition. No exam answers are modified. */
(function(){"use strict";
const KEY="n5quest-learning-studio-v1";
const defaults=Object.freeze({furigana:true,romaji:false,autoVoice:false,repeat:1,rate:.95,preset:"custom"});
const presets={beginner:{furigana:true,romaji:true,autoVoice:true,repeat:2,rate:.82},balanced:{furigana:true,romaji:false,autoVoice:false,repeat:1,rate:.95},challenge:{furigana:false,romaji:false,autoVoice:false,repeat:1,rate:1.08}};
function normalize(v){v=v&&typeof v==="object"?v:{};return {furigana:v.furigana!==false,romaji:v.romaji===true,autoVoice:v.autoVoice===true,repeat:[1,2,3].includes(Number(v.repeat))?Number(v.repeat):1,rate:[.82,.95,1.08].includes(Number(v.rate))?Number(v.rate):.95,preset:["beginner","balanced","challenge"].includes(v.preset)?v.preset:"custom"};}
function load(){try{return normalize(JSON.parse(localStorage.getItem(KEY)||"{}"));}catch{return normalize(null);}}
let prefs=load(),generation=0;
function current(){return {...prefs};}
function set(patch){const next=normalize({...prefs,...patch});try{localStorage.setItem(KEY,JSON.stringify(next));}catch{return false;}prefs=next;apply();return true;}
function preset(id){return Object.prototype.hasOwnProperty.call(presets,id)&&set({...presets[id],preset:id});}
function reset(){return set(defaults);}
function apply(){if(typeof document==="undefined")return;document.documentElement.dataset.studyFurigana=String(prefs.furigana);document.documentElement.dataset.studyRomaji=String(prefs.romaji);if(typeof currentVoiceRate==="number")currentVoiceRate=prefs.rate;}
function readingParts(word,reading,romanize){
 const raw=String(reading||"").normalize("NFKC"),jp=String(word||"").normalize("NFKC");
 const parts=raw.split(/[・･·、,／/;；\s]+/).filter(Boolean);
 let kana=[...new Set(parts.filter(x=>/^[ぁ-ゖァ-ヶー]+$/u.test(x)))];
 if(!kana.length&&/^[ぁ-ゖァ-ヶー]+$/u.test(jp))kana=[jp];
 const latin=[...new Set(parts.filter(x=>/^[a-zāīūēōâîûêô'-]+$/i.test(x)))];
 return {kana:kana.join(" / "),romaji:latin.length?latin.join(" / "):typeof romanize==="function"?kana.map(romanize).join(" / "):""};
}
function hintsAllowed(surface,revealed=false){return surface==="lesson"||surface==="dictionary"||surface==="review"&&revealed===true;}
function stop(){generation++;window.n5QuestListening?.stop?.();if(!window.n5QuestListening)void window.n5QuestVoice?.stop?.();}
async function repeat(play,valid=()=>true,count=prefs.repeat){
 stop();const id=generation,n=[1,2,3].includes(count)?count:1;
 for(let i=0;i<n;i++){if(id!==generation||!valid())return false;const ok=await play(i);if(!ok||id!==generation||!valid())return false;}
 return true;
}
function auto(word,reading,surface,revealed=false){
 if(!prefs.autoVoice||!hintsAllowed(surface,revealed))return false;
 const parts=readingParts(word,reading);
 // Do not guess a homograph. Automatic speech is opt-in and uses exact recordings only.
 if(!parts.kana||parts.kana.includes(" / "))return false;
 const locked=window.n5QuestWordAudio,extra=window.n5QuestRecordedAudio,sha=locked?.find(word,parts.kana),clip=extra?.lookup(word,parts.kana);
 const play=sha&&locked?.play?async()=>await locked.play(sha,prefs.rate)===true:clip&&extra?.play?async()=>await extra.play(word,prefs.rate,parts.kana)==="ended":null;
 if(!play)return false;
 void repeat(play,()=>typeof document==="undefined"||!!document.querySelector("#page-"+(surface==="dictionary"?"practice":surface)+".active"),1);
 return true;
}
function annotate(host,word,reading,surface,revealed=false){
 if(!host||!hintsAllowed(surface,revealed))return;
 const p=readingParts(word,reading,window.n5QuestDictionary?.roman);
 host.replaceChildren();
 if(p.kana){const a=document.createElement("span");a.className="study-kana";a.lang="ja";a.textContent=p.kana;host.append(a);}
 if(p.romaji){const a=document.createElement("span");a.className="study-romaji";a.lang="en";a.textContent=p.romaji;host.append(a);}
}
function lesson(rows){
 const nodes=document.querySelectorAll("#lessonContent .word-row");
 rows.forEach((raw,i)=>{
  const w=window.n5QuestOpenVocabulary?.corrected(raw)||raw,row=nodes[i],strong=row?.querySelector("strong"),reading=row?.querySelector(":scope > span");
  if(!row||!strong||!reading)return;
  const p=readingParts(w[0],w[1],window.n5QuestDictionary?.roman);
  // Whole-word ruby from a reviewed reading; never infer per-kanji segmentation.
  if(p.kana&&/\p{Script=Han}/u.test(w[0])){
   const ruby=document.createElement("ruby"),rt=document.createElement("rt");
   rt.className="study-furigana";rt.textContent=p.kana;while(strong.firstChild)ruby.append(strong.firstChild);ruby.append(rt);strong.append(ruby);
  }
  reading.classList.add("study-reading");annotate(reading,w[0],w[1],"lesson");
  const button=row.querySelector("button.speak");if(button)button.onclick=()=>speak(w[0],w[1]);
 });
}
const copy={
ru:{title:"Настройки обучения",intro:"Подсказки действуют только в изучении слов и после раскрытия карточки. Экзамены не меняются.",preset:"Режим обучения",beginner:"С нуля",balanced:"Сбалансированный",challenge:"Без подсказок",custom:"Свои настройки",furigana:"Фуригана и чтение каной",romaji:"Ромадзи",autoVoice:"Автоозвучка после раскрытия карточки",rate:"Скорость аудио",repeat:"Повторов аудирования за нажатие",note:"Автоозвучка использует только доступные записи носителей. Повтор действует в обычном аудировании, не на экзамене.",reset:"Сбросить настройки обучения",saved:"Сохранено",error:"Не удалось сохранить"},
en:{title:"Learning studio",intro:"Reading hints apply to study words and revealed cards only. Exams are unchanged.",preset:"Study preset",beginner:"Beginner",balanced:"Balanced",challenge:"Challenge",custom:"Custom",furigana:"Furigana and kana readings",romaji:"Romaji",autoVoice:"Automatic audio after revealing a card",rate:"Audio speed",repeat:"Listening repeats per tap",note:"Automatic audio uses available recordings only. Repetition is for regular listening practice, not exams.",reset:"Reset learning settings",saved:"Saved",error:"Could not save"},
ja:{title:"学習設定",intro:"読み方のヒントは学習中とカードの答えを表示した後だけ有効です。試験は変更されません。",preset:"学習モード",beginner:"初心者",balanced:"バランス",challenge:"ヒントなし",custom:"カスタム",furigana:"ふりがな・読み方",romaji:"ローマ字",autoVoice:"カードの答えを表示した後に自動再生",rate:"再生速度",repeat:"1回の操作での再生回数",note:"自動再生は収録音声のみです。繰り返しは通常練習のみ有効です。",reset:"学習設定をリセット",saved:"保存しました",error:"保存できませんでした"}};
function mount(){
 const root=document.getElementById("n5LearningSettings");if(!root)return;
 const t=copy[document.querySelector("#language")?.value]||copy.ru;
 const el=(tag,text="")=>{const e=document.createElement(tag);e.textContent=text;return e;};
 const status=el("p");status.setAttribute("role","status");
 const update=(ok)=>{mount();document.getElementById("n5LearningStatus").textContent=ok?t.saved:t.error;};
 const field=(key,options)=>{const label=el("label",t[key]),input=el("select");input.id="study-"+key;label.htmlFor=input.id;for(const [v,name] of options){const o=el("option",name);o.value=String(v);input.append(o);}input.value=String(prefs[key]);input.onchange=()=>update(key==="preset"?input.value==="custom"?set({preset:"custom"}):preset(input.value):set({[key]:Number(input.value),preset:"custom"}));label.append(input);return label;};
 const toggle=key=>{const label=el("label"),input=el("input");input.type="checkbox";input.checked=prefs[key];input.onchange=()=>update(set({[key]:input.checked,preset:"custom"}));label.className="study-toggle";label.append(input,el("span",t[key]));return label;};
 root.replaceChildren(el("h3",t.title),el("p",t.intro),field("preset",["custom","beginner","balanced","challenge"].map(k=>[k,t[k]])),toggle("furigana"),toggle("romaji"),toggle("autoVoice"),field("rate",[.82,.95,1.08].map(n=>[n,n+"×"])),field("repeat",[1,2,3].map(n=>[n,n+"×"])),el("small",t.note));
 const b=el("button",t.reset);b.type="button";b.className="secondary";b.onclick=()=>update(reset());status.id="n5LearningStatus";root.append(b,status);
}
window.n5QuestLearningStudio=Object.freeze({normalize,current,set,preset,reset,readingParts,hintsAllowed,annotate,lesson,auto,repeat,stop,mount,apply});
if(typeof document!=="undefined"){apply();mount();document.querySelector("#language")?.addEventListener("change",mount);window.addEventListener("pageshow",apply);}
})();
