/* Independent CEFR-oriented practice. Never imports or embeds Marugoto audio. */
(function(){"use strict";
const data=window.n5QuestA1A2Data;
const key="n5quest-a1a2-progress-v1";
const copy={
ru:{title:"Японский для жизни · A1–A2",intro:"27 тем и 36 упражнений повседневного общения. Дополнительный маршрут, отдельно от JLPT.",sources:"Аудиоматериалы Marugoto",official:"Официальный сайт",activity:"Katsudoo · аудио и общение",competence:"Rikai · лексика и грамматика",note:"Материалы Marugoto открываются на сайте Japan Foundation. Задания N5 Quest самостоятельные; это не официальный курс Marugoto.",listen:"Слушать запись",reading:"Текстовое задание",native:"Запись носителя",pending:"Записи пока нет",show:"Показать текст",hide:"Скрыть текст",retry:"Повторить",right:"Верно!",wrong:"Попробуй ещё раз.",done:"Пройдено",start:"Начать",progress:"заданий пройдено",extra:"Доп. задание",lessons:"Уроки",audioError:"Не удалось воспроизвести запись. Попробуй снова.",local:"Прогресс сохраняется на этом устройстве."},
en:{title:"Everyday Japanese · A1–A2",intro:"27 topics and 36 everyday exercises, separate from JLPT practice.",sources:"Marugoto audio resources",official:"Official site",activity:"Katsudoo · audio and communication",competence:"Rikai · vocabulary and grammar",note:"Marugoto materials open on the Japan Foundation site. N5 Quest exercises are independent, not an official Marugoto course.",listen:"Play recording",reading:"Reading exercise",native:"Native recording",pending:"Recording not yet available",show:"Show transcript",hide:"Hide transcript",retry:"Try again",right:"Correct!",wrong:"Try again.",done:"Completed",start:"Start",progress:"exercises completed",extra:"Extra exercise",lessons:"Lessons",audioError:"Recording failed. Try again.",local:"Progress is saved on this device."},
ja:{title:"生活の日本語 · A1–A2",intro:"日常会話27テーマ・36問。JLPTとは別の練習です。",sources:"まるごとの音声教材",official:"公式サイト",activity:"かつどう・音声と会話",competence:"りかい・語彙と文法",note:"まるごとの教材は国際交流基金のサイトで開きます。N5 Questの問題は独自のもので、公式コースではありません。",listen:"録音を聞く",reading:"読解問題",native:"録音あり",pending:"録音は未収録",show:"文字を見る",hide:"文字を隠す",retry:"もう一度",right:"正解！",wrong:"もう一度考えましょう。",done:"完了",start:"開始",progress:"問題完了",extra:"追加問題",lessons:"課",audioError:"再生できません。もう一度お試しください。",local:"進捗はこの端末に保存されます。"}};
function validProgress(value){const allowed=new Set(data.rows.map(r=>r.id));return [...new Set(Array.isArray(value)?value.filter(x=>allowed.has(x)):[])];}
function load(){try{return validProgress(JSON.parse(localStorage.getItem(key)||"[]"));}catch{return [];}}
function native(row){return Boolean(window.n5QuestRecordedIndex?.sentences?.[row.text]&&window.n5QuestRecordedAudio?.lookup(row.text));}
function official(level,kind){return "https://www.marugoto.jpf.go.jp/en/download/"+level.slug+"_"+kind+"/";}
let level="a1",selected=null,show=false,feedback="",completed=[],sessionOptions=[];
const q=id=>document.getElementById(id),lang=()=>q("language")?.value||"ru",t=()=>copy[lang()]||copy.ru;
function el(tag,text="",cls=""){const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e;}
function button(text,fn,cls="secondary"){const e=el("button",text,cls);e.type="button";e.onclick=fn;return e;}
function link(text,url){const e=el("a",text,"a1a2-link");e.href=url;e.target="_blank";e.rel="noopener noreferrer";return e;}
function shuffle(options){const a=[...options];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function stop(){window.n5QuestLearningStudio?.stop();void window.n5QuestVoice?.stop?.();}
function select(row){stop();selected=row.id;show=!native(row);feedback="";sessionOptions=shuffle(row.options);render();q("a1a2Exercise")?.scrollIntoView?.({block:"nearest"});}
function answer(row,option){if(option!==row.options[row.correct]){feedback="wrong";render();return;}feedback="right";completed=validProgress([...completed,row.id]);try{localStorage.setItem(key,JSON.stringify(completed));}catch{}render();}
function render(){
 const root=q("n5A1A2");if(!root)return;const w=t(),l=data.levels.find(x=>x.id===level),rows=data.rows.filter(x=>x.level===level);
 q("a1a2Title").textContent=w.title;const count=q("a1a2SummaryCount");if(count)count.textContent=completed.length+"/"+data.rows.length;if(!q("a1a2Disclosure")?.open)return;
 q("a1a2Intro").textContent=w.intro;q("a1a2Note").textContent=w.note+" "+w.local;
 const tabs=q("a1a2Tabs");tabs.replaceChildren();for(const v of data.levels){const b=button(v.label,()=>{stop();level=v.id;selected=null;feedback="";render();});b.setAttribute("aria-pressed",String(level===v.id));tabs.append(b);}
 q("a1a2Progress").textContent=rows.filter(r=>completed.includes(r.id)).length+"/"+rows.length+" · "+w.progress;
 const source=q("a1a2Sources");source.replaceChildren(el("h4",w.sources),link(w.activity,official(l,"a")),link(w.competence,official(l,"c")));if(l.plus)source.append(link(w.official,l.plus));
 const list=q("a1a2Topics");list.replaceChildren();
 for(const r of [...rows].sort((a,b)=>a.topic-b.topic||Number(!!a.supplement)-Number(!!b.supplement))){const b=button("",()=>select(r),"a1a2-topic");b.setAttribute("aria-pressed",String(selected===r.id));b.append(el("strong",String(r.topic).padStart(2,"0")+" · "+(r.title[lang()]||r.title.ru)+(r.supplement?" · "+w.extra:"")),el("small",w.lessons+" "+(r.topic*2-1)+"–"+r.topic*2+" · "+(native(r)?w.native:w.reading)+(completed.includes(r.id)?" · ✓ "+w.done:"")));list.append(b);}
 const host=q("a1a2Exercise"),row=rows.find(r=>r.id===selected);host.replaceChildren();host.hidden=!row;if(!row)return;
 host.append(el("h4",row.title[lang()]||row.title.ru),el("small",native(row)?w.native:w.pending+" · "+w.reading));
 if(native(row)){host.append(button(w.listen,async()=>{const id=selected;const study=window.n5QuestLearningStudio;const valid=()=>selected===id&&!!q("a1a2Disclosure")?.open&&!!document.querySelector("#page-learn.active");const ok=study?await study.repeat(()=>window.n5QuestVoice?.speakRecorded(row.text,study.current().rate),valid):await window.n5QuestVoice?.speakRecorded(row.text);if(!ok&&selected===id){const status=q("a1a2Feedback");if(status)status.textContent=w.audioError;}},"primary"),button(show?w.hide:w.show,()=>{show=!show;render();}));}
 if(show||feedback==="right"||!native(row)){const p=el("p",row.text,"a1a2-passage");p.lang="ja";host.append(p);}
 const question=el("strong",row.question);question.lang="ja";host.append(question);
 for(const option of sessionOptions){const b=button(option,()=>answer(row,option));b.lang="ja";b.disabled=feedback==="right";if(feedback==="right"&&option===row.options[row.correct])b.classList.add("a1a2-correct");host.append(b);}
 const status=el("p",feedback?w[feedback]:"");status.id="a1a2Feedback";status.setAttribute("role","status");host.append(status);if(feedback==="right"&&row.explain)host.append(el("p",row.explain[lang()]||row.explain.ru));
}
window.n5QuestA1A2=Object.freeze({validProgress,native,official,render});
if(typeof document!=="undefined"){completed=load();const disclosure=q("a1a2Disclosure");if(disclosure){try{disclosure.open=localStorage.getItem("n5quest-a1a2-open")==="1";}catch{}disclosure.addEventListener("toggle",()=>{try{localStorage.setItem("n5quest-a1a2-open",disclosure.open?"1":"0");}catch{}if(!disclosure.open&&document.querySelector("#page-learn.active"))stop();if(disclosure.open)render();});}q("language")?.addEventListener("change",render);render();}
})();
