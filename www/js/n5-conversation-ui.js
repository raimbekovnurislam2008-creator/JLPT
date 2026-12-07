/* Interactive scripted conversations; no microphone, network or free-form AI required. */
(function(){"use strict";
const api=window.n5QuestConversations;
const words={
ru:{title:"Японские диалоги",intro:"8 ситуаций · 24 реплики · чтение и аудирование",open:"Начать разговор",read:"Читать",listen:"На слух",back:"К ситуациям",hear:"Послушать",hint:"Показать текст",choose:"Выбери подходящий ответ",you:"Ты",correct:"Верно!",wrong:"Подходящий ответ",next:"Продолжить",done:"Разговор завершён",best:"Лучший результат",retry:"Повторить",audio:"Послушать ответ",noScore:"Ещё не пройдено",note:"Учебные сценарии с фиксированными репликами. Озвучивание зависит от японского голоса устройства.",repair:"Продолжаем с правильной репликой"},
en:{title:"Japanese conversations",intro:"8 situations · 24 turns · reading and listening",open:"Start a conversation",read:"Read",listen:"Listen",back:"All situations",hear:"Play audio",hint:"Show text",choose:"Choose the appropriate reply",you:"You",correct:"Correct!",wrong:"Suitable reply",next:"Continue",done:"Conversation complete",best:"Best result",retry:"Try again",audio:"Listen to reply",noScore:"Not completed",note:"Scripted practice scenes. Audio requires a Japanese voice on your device.",repair:"Continue with the correct reply"},
ja:{title:"日本語会話",intro:"8場面・24問・読解と聴解",open:"会話を始める",read:"読む",listen:"聞く",back:"場面一覧",hear:"聞く",hint:"文字を見る",choose:"適切な返事を選びましょう",you:"あなた",correct:"正解！",wrong:"適切な返事",next:"次へ",done:"会話練習完了",best:"最高得点",retry:"もう一度",audio:"返事を聞く",noScore:"未完了",note:"決まった台詞で練習します。音声には端末の日本語音声が必要です。",repair:"正しい返事で会話を続けます"}
};
let session=null,hint=false;
const q=id=>document.getElementById(id);
const locale=()=>document.querySelector("#language")?.value||"ru";
const labels=()=>words[locale()]||words.ru;
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text??"";if(cls)n.className=cls;return n;}
function btn(text,fn,cls="secondary"){const b=el("button",text,cls);b.type="button";b.addEventListener("click",fn);return b;}
function bubble(role,text,own=false){const n=el("div","","n5-conversation-bubble"+(own?" own":""));n.append(el("small",role),el("p",text));n.lastChild.lang="ja";return n;}
function start(id,mode){session=api.start(id,mode);hint=false;render();}
function render(){
 const host=q("n5ConversationBody");if(!host)return;
 const t=labels();q("n5ConversationTitle").textContent=t.title;q("n5ConversationIntro").textContent=t.intro;q("n5ConversationOpen").textContent=t.open;q("n5ConversationNote").textContent=t.note;
 host.replaceChildren();
 if(!session){
  for(const scene of api.scenes){
   const row=el("article","","n5-conversation-scene"),title=el("strong",scene.icon+" "+scene[locale()]),best=typeof state==="undefined"?null:state.dialogueBest?.[scene.id];
   row.append(title,el("small",Number.isInteger(best)?t.best+": "+best+"/"+scene.turns.length:t.noScore),btn(t.read,()=>start(scene.id,"read")),btn(t.listen,()=>start(scene.id,"listen")));
   host.append(row);
  }return;
 }
 const scene=api.lookup(session.id),current=session.items[session.index],answered=session.answers.length>session.index;
 host.append(btn(t.back,()=>{session=null;hint=false;render();}),el("h4",scene.icon+" "+scene[locale()]));
 const progress=el("progress","");progress.max=session.items.length;progress.value=session.index;progress.setAttribute("aria-label",session.index+"/"+session.items.length);host.append(progress);
 if(!current){
  host.append(el("h3",t.done),el("p",api.score(session)+" / "+session.items.length,"n5-conversation-score"),btn(t.retry,()=>start(scene.id,session.mode),"primary"));return;
 }
 const log=el("div","","n5-conversation-log");
 for(let i=0;i<session.index;i++){log.append(bubble(scene.role,session.items[i].prompt),bubble(t.you,session.items[i].correct,true));}
 const visible=session.mode==="read"||hint||answered;
 log.append(bubble(scene.role,visible?current.prompt:"♪"));
 if(answered)log.append(bubble(t.you,current.correct,true));
 host.append(log,btn(t.hear,()=>{if(window.n5QuestVoice?.speak)void window.n5QuestVoice.speak(current.prompt,typeof currentVoiceRate==="number"?currentVoiceRate:.95,"","partner");else speak(current.prompt);}));
 if(!visible)host.append(btn(t.hint,()=>{hint=true;render();}));
 host.append(el("p",t.choose,"muted"));
 for(const option of current.options){
  const b=btn(option,()=>{if(api.answer(session,option))render();});b.lang="ja";b.disabled=answered;
  if(answered){if(option===current.correct)b.classList.add("n5-visual-correct");else if(option===session.answers[session.index].choice)b.classList.add("n5-visual-wrong");}host.append(b);
 }
 if(answered){
  const correct=session.answers[session.index].correct,feedback=el("div","","n5-conversation-feedback");feedback.setAttribute("role","status");
  feedback.append(el("strong",correct?t.correct:t.wrong+": "+current.correct),el("p",current.explain[locale()]||current.explain.ru));
  if(!correct)feedback.append(el("small",t.repair));
  host.append(feedback,btn(t.audio,()=>{if(window.n5QuestVoice?.speak)void window.n5QuestVoice.speak(current.correct,typeof currentVoiceRate==="number"?currentVoiceRate:.95,"","learner");else speak(current.correct);}),btn(t.next,()=>{
   if(!api.next(session))return;hint=false;
   if(session.index===session.items.length&&typeof state!=="undefined"&&api.record(state,session)){window.n5QuestChallenges?.record(state,"dialogue",session.id);window.n5QuestAnalytics?.track(state,"dialogue");save();}
   render();
  },"primary"));
 }
}
function init(){
 const open=q("n5ConversationOpen");if(!open)return;
 open.addEventListener("click",()=>{const section=q("n5ConversationSection");section.hidden=!section.hidden;open.setAttribute("aria-expanded",String(!section.hidden));if(!section.hidden){render();section.scrollIntoView({block:"start"});}});
 document.querySelector("#language")?.addEventListener("change",render);
 render();
}
window.n5QuestConversationUI={render};
if(typeof document!=="undefined")init();
})();
