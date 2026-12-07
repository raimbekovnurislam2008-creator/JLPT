/* N5 Quest: ten repeatable practice variants for JLPT N5/NAT-TEST 5Q.
 * These are original training simulations, not official or scaled exam results.
 */
(function(){"use strict";
const KEYS=["vocab","kanji","grammar","reading","listening"];
// Official section durations and approximate JLPT / published NAT totals.
// https://www.jlpt.jp/sp/e/topics/202009091599642827.html
// https://nat-test.jp/en/level.html
// Individual question subtypes remain training approximations.
const VARIANTS=10;
const PHASES=Object.freeze([
 {id:"words",skills:["kanji","vocab"],seconds:1200},
 {id:"text",skills:["grammar","reading"],seconds:2400},
 {id:"audio",skills:["listening"],seconds:1800}
]);
const CONFIG={
 jlpt:{name:"JLPT N5",seconds:90*60,counts:{vocab:9,kanji:12,grammar:17,reading:5,listening:24}},
 nat:{name:"NAT-TEST 5Q",seconds:90*60,counts:{vocab:9,kanji:12,grammar:17,reading:5,listening:24}}
};
const I18N={
 ru:{variant:"Вариант",start:"Начать расширенный пробный экзамен",question:"заданий",minutes:"минут",disclaimer:"Авторские тренировочные задания · не официальный экзамен",
 answered:"Отвечено",missed:"Пропущено",raw:"Результаты по разделам (без шкалирования JLPT/NAT)",knowledge:"Слова, кандзи, грамматика и чтение",listening:"Аудирование",
 practice:"Потренировать слабый навык",resultNote:"Проценты — доля правильных ответов в этой симуляции, не официальные баллы и не гарантия сдачи.",
 selected:"Ответ сохранён. Правильный ответ покажем после завершения.",audioHint:"Прослушай запись. Текст ошибок доступен после экзамена.",transcript:"Текст аудио",timeUp:"Время закончилось",
 names:{vocab:"Слова",kanji:"Кандзи",grammar:"Грамматика",reading:"Чтение",listening:"Аудирование"}},
 en:{variant:"Variant",start:"Start extended mock exam",question:"questions",minutes:"minutes",disclaimer:"Original practice questions · not an official examination",
 answered:"Answered",missed:"Unanswered",raw:"Section scores (not JLPT/NAT scaled scores)",knowledge:"Vocabulary, kanji, grammar and reading",listening:"Listening",
 practice:"Practice weakest skill",resultNote:"These are raw practice percentages, not official scores or guarantees of a pass.",
 selected:"Answer recorded. Correct answers are shown after the exam.",audioHint:"Listen first. Transcripts for mistakes are available after the exam.",transcript:"Audio transcript",timeUp:"Time has expired",
 names:{vocab:"Vocabulary",kanji:"Kanji",grammar:"Grammar",reading:"Reading",listening:"Listening"}},
 ja:{variant:"模擬試験",start:"模擬試験を始める",question:"問",minutes:"分",disclaimer:"オリジナル練習問題・公式試験ではありません",
 answered:"解答済み",missed:"未解答",raw:"分野別結果（公式の換算点ではありません）",knowledge:"語彙・漢字・文法・読解",listening:"聴解",
 practice:"苦手分野を練習",resultNote:"正答率は練習の目安であり、公式得点や合格保証ではありません。",
 selected:"解答を記録しました。正解は試験後に表示されます。",audioHint:"まず音声を聞きましょう。試験後に間違えた問題のスクリプトを確認できます。",transcript:"音声スクリプト",timeUp:"試験時間が終了しました",
 names:{vocab:"語彙",kanji:"漢字",grammar:"文法",reading:"読解",listening:"聴解"}}
};
function labels(lang){return I18N[lang]||I18N.ru;}
function hash(str){let n=2166136261>>>0;for(const char of String(str))n=Math.imul(n^char.charCodeAt(0),16777619)>>>0;return n;}
function unique(items){const seen=new Set();return(items||[]).filter(q=>{if(!Array.isArray(q)||!Array.isArray(q[2])||q[2].length!==4)return false;
 const key=String(q[0]);if(!key||seen.has(key)||new Set(q[2]).size!==4||q[2][q[3]]!==q[1])return false;
 seen.add(key);return true;});}
function select(pool,count,variant,type,key,seen){
 const valid=unique(pool);
 if(valid.length<count)throw Error("Not enough unique N5 "+key+" questions: "+valid.length+"/"+count);
 const ranked=valid.slice().sort((a,b)=>hash(type+":"+key+":"+a[0])-hash(type+":"+key+":"+b[0]));
 const start=((variant-1)*count)%ranked.length;
 const rotated=Array.from({length:ranked.length},(_,i)=>ranked[(start+i)%ranked.length]);
 const marked=new Set(Array.isArray(seen)?seen:[]);
 const prep=window.n5QuestExamPrep;
 const unseen=rotated.filter(q=>!marked.has(prep?.key(q,key)));
 const reused=rotated.filter(q=>marked.has(prep?.key(q,key)));
 // Prefer unique source passages / audio scripts within one exam, then fill from
 // remaining questions if the pool is too small. Report exposure honestly.
 const ordered=[...unseen,...reused],chosen=[],sources=new Set();
 for(const question of ordered){
  const source=question[5]?.audio||question[5]?.passage||question[0];
  if(sources.has(source))continue;
  sources.add(source);chosen.push(question);if(chosen.length===count)break;
 }
 if(chosen.length<count)for(const question of ordered){if(!chosen.includes(question))chosen.push(question);if(chosen.length===count)break;}
 return chosen.map(question=>{
  const copy=[...question];copy[6]={...(question[6]||{}),section:key};return copy;
 });
}
function build(type,variant,pools,seenQuestions={}){
 if(!CONFIG[type])throw Error("Unknown N5 exam type");
 const selected=Number(variant);
 if(!Number.isInteger(selected)||selected<1||selected>VARIANTS)throw Error("Variant must be 1–"+VARIANTS);
 const config=CONFIG[type];const questions=[];
 for(const phase of PHASES)for(const key of phase.skills){
  const pool=pools[key],count=config.counts[key];
  if(key==="kanji"){
   const reading=unique(pool).filter(q=>q[6]?.kind==="reading");
   const written=unique(pool).filter(q=>q[6]?.kind==="writtenForm");
   if(reading.length>=7&&written.length>=5){
    questions.push(...select(reading,7,selected,type,key,seenQuestions?.[key]),...select(written,5,selected,type,key,seenQuestions?.[key]));
    continue;
   }
  }
  const plan=key==="vocab"?[["context",6],["paraphrase",3]]:key==="grammar"?(type==="nat"?[["form",9],["sentenceOrder",4],["textGrammar",4]]:[["form",8],["sentenceOrder",5],["textGrammar",4]]):key==="listening"?[["task",8],["point",10],["quick",6]]:null;
  if(plan){
   const valid=unique(pool),groups=plan.map(([kind,n])=>({kind,n,items:valid.filter(q=>(q[6]?.kind||(key==="grammar"?"form":"point"))===kind)}));
   if(groups.every(g=>g.items.length>=g.n)){
    for(const g of groups)questions.push(...select(g.items,g.n,selected,type,key,seenQuestions?.[key]));
    continue;
   }
  }
  questions.push(...select(pool,count,selected,type,key,seenQuestions?.[key]));
 }
 let offset=0;
 const phases=PHASES.map(p=>{const start=offset;offset+=p.skills.reduce((n,k)=>n+config.counts[k],0);return {...p,start,end:offset};});
 return {type,variant:selected,name:config.name,seconds:config.seconds,questions,counts:config.counts,phases,total:questions.length,coverage:window.n5QuestExamPrep?.coverage(questions,seenQuestions)};
}
function phaseName(phase,lang){
 const names={ru:{words:"Слова и кандзи",text:"Грамматика и чтение",audio:"Аудирование"},en:{words:"Vocabulary and kanji",text:"Grammar and reading",audio:"Listening"},ja:{words:"文字・語彙",text:"文法・読解",audio:"聴解"}};
 return (names[lang]||names.ru)[phase?.id]||"";
}
function remaining(deadline,now){return Math.max(0,Math.ceil((deadline-now)/1000));}
function sectionStats(questions,attempts){
 const data={};
 for(const key of KEYS)data[key]={total:0,answered:0,correct:0};
 for(const q of questions){const section=q[6]?.section;if(data[section])data[section].total++;}
 for(const key of KEYS){
  const raw=attempts?.[key]||{};
  const entry=data[key];
  entry.answered=Math.min(entry.total,Math.max(0,Math.floor(Number(raw.total)||0)));
  entry.correct=Math.min(entry.answered,Math.max(0,Math.floor(Number(raw.correct)||0)));
  entry.skipped=entry.total-entry.answered;
  entry.percent=entry.total?Math.round(entry.correct/entry.total*100):0;
 }
 return data;
}
function summarize(sections){
 const safe={};
 for(const key of KEYS){
  const src=sections?.[key]||{};
  const total=Math.min(1000,Math.max(0,Math.floor(Number(src.total)||0)));
  const answered=Math.min(total,Math.max(0,Math.floor(Number(src.answered??src.total)||0)));
  const correct=Math.min(answered,Math.max(0,Math.floor(Number(src.correct)||0)));
  safe[key]={total,answered,correct,skipped:total-answered,percent:total?Math.round(correct/total*100):0};
 }
 const summarizeKeys=keys=>keys.reduce((a,key)=>{const x=safe[key];a.total+=x.total;a.answered+=x.answered;a.correct+=x.correct;return a;},{total:0,answered:0,correct:0});
 return {sections:safe,knowledge:summarizeKeys(KEYS.filter(k=>k!=="listening")),listening:summarizeKeys(["listening"])};
}
function summaryHtml(record,lang){
 const t=labels(lang),sections=record.sections||{},report=summarize(sections);
 const group=(name,stats)=>'<div class="n5-mock-group"><b>'+name+'</b><strong>'+stats.correct+'/'+stats.total+'</strong><small>'+t.answered+': '+stats.answered+' · '+t.missed+': '+(stats.total-stats.answered)+'</small></div>';
 const rows=KEYS.map(key=>{const v=report.sections[key];return '<div class="n5-mock-result-row"><div><b>'+t.names[key]+'</b><strong>'+v.correct+'/'+v.total+' · '+v.percent+'%</strong></div><progress max="100" value="'+v.percent+'" aria-label="'+t.names[key]+'"></progress><small>'+t.answered+': '+v.answered+' · '+t.missed+': '+v.skipped+'</small></div>';}).join("");
 const weak=KEYS.filter(key=>report.sections[key].total>0).sort((a,b)=>report.sections[a].percent-report.sections[b].percent)[0];
 return '<section class="n5-mock-report"><h3>'+t.raw+'</h3><div class="n5-mock-groups">'+group(t.knowledge,report.knowledge)+group(t.listening,report.listening)+'</div><div class="n5-mock-result-grid">'+rows+'</div><p class="n5-mock-disclaimer">'+t.resultNote+'</p>'+
 (weak?'<button class="secondary" onclick="startQuiz(\''+weak+'\')">'+t.practice+': '+t.names[weak]+'</button>':"")+'</section>';
}
function historyHtml(record,lang){
 if(!record||!record.sections)return"";
 const t=labels(lang),report=summarize(record.sections);
 return '<details class="n5-mock-history"><summary>'+t.raw+'</summary><p>'+t.knowledge+': '+report.knowledge.correct+'/'+report.knowledge.total+' · '+t.listening+': '+report.listening.correct+'/'+report.listening.total+'</p></details>';
}
function localizeUI(lang){
 const t=labels(lang);
 for(const type of ["jlpt","nat"]){
  const config=CONFIG[type],total=Object.values(config.counts).reduce((n,v)=>n+v,0);
  const label=document.querySelector("[data-mock-label="+type+"]");
  const info=document.querySelector("[data-mock-description="+type+"]");
  if(label)label.textContent=t.variant;
  if(info)info.textContent=total+" "+t.question+" · "+(config.seconds/60)+" "+t.minutes+" · "+t.disclaimer;
 }
}
function init(){
 document.querySelector("#language")?.addEventListener("change",()=>localizeUI(document.querySelector("#language")?.value||"ru"));
 localizeUI(document.querySelector("#language")?.value||"ru");
}
window.n5QuestMock=Object.freeze({build,CONFIG,KEYS,VARIANTS,PHASES,phaseName,remaining,labels,sectionStats,summarize,summaryHtml,historyHtml,localizeUI});
if(typeof document!=="undefined")init();
})();
