"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const root=path.resolve(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const mistakeSource=read("js/n5-mistake-review.js");
const voiceSource=read("js/n5-listening-dialogue.js");
const app=read("js/app.js"),html=read("index.html"),sw=read("sw.js");
function createMistakeEnv(initial=[],skill="all"){
 const state={mistakes:initial},select={value:skill,addEventListener(){}},lang={value:"ru",addEventListener(){}},started=[];
 const ctx={window:{},state,quiz:null,document:{querySelector(id){
  if(id==="#n5MistakeSkill")return select;
  if(id==="#language")return lang;
  return null;
 }},startCustomQuiz(qs,title){started.push({qs,title});ctx.quiz={qs,title};}};
 vm.createContext(ctx);vm.runInContext(mistakeSource,ctx);
 return {api:ctx.window.n5QuestMistakeReview,ctx,state,started,select,lang};
}
function sample(i=1,section="grammar"){
 return {question:"問題"+i,answer:"正解"+i,section,options:["違い１","正解"+i,"違い２","違い３"],
   correctIndex:1,explain:"「から」を使います。",date:"2026-12-07",
   explainI18n:{ru:"Это причина",en:"This gives a reason",ja:"理由を表します"}};
}
test("existing records are readable but never become invented multiple-choice questions",()=>{
 const old={question:"古い問題",answer:"古い答え",section:"grammar",explain:"Old record"};
 const h=createMistakeEnv([old,sample(1),{...sample(2),correctIndex:2}]);
 assert.equal(h.api.valid(old),false);
 assert.equal(h.api.ready().length,1);
 assert.equal(h.api.ready()[0].question,"問題1");
 assert.equal(h.api.count(),1);
 assert.equal(h.api.choose(),true);
 assert.equal(h.started.length,1);
 assert.equal(h.started[0].qs.length,1);
 assert.equal(h.started[0].qs[0][2][h.started[0].qs[0][3]],"正解1");
 assert.equal(h.ctx.quiz.mistakeReview,true);
 assert.equal(h.state.mistakes.length,3,"starting review does not discard legacy data");
});
test("duplicate mistakes are retried once; correcting removes all duplicates, not other sections",()=>{
 const a=sample(1),old=sample(2,"reading");
 const h=createMistakeEnv([a,{...a,date:"2026-12-06"},old]);
 assert.equal(h.api.ready().length,2);
 assert.equal(h.api.remove(["問題1","正解1",[],1,"",null,{section:"grammar"}]),2);
 assert.equal(h.state.mistakes.length,1);
 assert.equal(h.state.mistakes[0].section,"reading");
 assert.equal(h.api.remove(a),0);
});
test("subject-specific mistake practice preserves audio, passages and explanation languages",()=>{
 const first={...sample(1,"listening"),audio:"男：おはよう。女：おはようございます。"};
 const second={...sample(2,"reading"),passage:"山田さんは本を読んでいます。",translation:"Ямада читает книгу."};
 const h=createMistakeEnv([first,second],"listening");
 assert.equal(h.api.ready("listening").length,1);
 assert.equal(h.api.ready("reading").length,1);
 h.api.choose();
 assert.equal(h.started[0].qs.length,1);
 assert.equal(h.started[0].qs[0][5].audio,first.audio);
 assert.equal(h.started[0].qs[0][7].en,first.explainI18n.en);
 h.select.value="reading";h.api.choose();
 assert.equal(h.started[1].qs[0][5].passage,second.passage);
 assert.equal(h.started[1].qs[0][5].translation,second.translation);
});
test("TTS speaks the dialogue instead of speaker labels while retaining source transcript",()=>{
 const window={};vm.runInNewContext(voiceSource,{window});
 const clean=window.n5QuestListening;
 const raw="女：何時に会いましょう。男：午後三時です。女：わかりました。";
 assert.equal(clean.hasRoles(raw),true);
 assert.equal(clean.spokenText(raw),"何時に会いましょう。午後三時です。わかりました。");
 assert.equal(clean.spokenText("母：まどを閉めて。子：はい。"),"まどを閉めて。はい。");
 assert.equal(clean.spokenText("山田さんは大学生です。"),"山田さんは大学生です。");
 assert.equal(raw,"女：何時に会いましょう。男：午後三時です。女：わかりました。");
 const start=app.indexOf("function playQuestionAudio(){"),end=app.indexOf("let noticeTimer;",start);
 assert.ok(start>=0&&end>start);
 const spoken=[];
 const ctx={window:{n5QuestListening:clean},quiz:{qs:[["いつですか。","三時",["三時","四時","五時","六時"],0,"",{audio:raw}]],index:0,listenPlays:{}},
 currentLang:()=>"ru",speak:value=>spoken.push(value),$:(s)=>s==="#n5AudioPlayCount"?{set textContent(v){ctx.counter=v}}:null};
 vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);
 vm.runInContext("playQuestionAudio();playQuestionAudio()",ctx);
 assert.deepEqual(spoken,["何時に会いましょう。午後三時です。わかりました。","何時に会いましょう。午後三時です。わかりました。"]);
 assert.equal(ctx.counter,"Прослушиваний: 2");
});
test("answer() stores all original choices and clearing solved review is automatic",()=>{
 const start=app.indexOf("function answer(i){"),end=app.indexOf("function nextQuestion(){",start);
 assert.ok(start>=0&&end>start);
 const h=createMistakeEnv([]),api=h.api,buttons=Array.from({length:4},()=>({classList:{add(){}},insertAdjacentText(){},setAttribute(){},disabled:false}));
 const feedback={"#feedback":{innerHTML:""},"#nextQ":{hidden:true}};
 const q=["わたし ___ 学生です。","は",["は","を","に","で"],0,"は marks the topic",null,{section:"grammar"}, {ru:"は — тема",en:"は marks the topic",ja:"「は」は話題です"}];
 let state={skillStats:{},mistakes:[],attempts:0,correct:0};
 const ctx={quiz:{qs:[q],index:0,score:0,answered:false,wrong:[],skill:"grammar"},state,
 window:{n5QuestMistakeReview:api},document:{querySelectorAll:()=>buttons,querySelector:()=>null},
 $:s=>feedback[s],currentLang:()=>"ru",today:()=>"2026-12-07",save(){},addXP(){},questText:()=>"",stage4Text:()=>"",readingTranslationsEn:{}};
 // The review API from the helper uses its own referenced state. Point both to the same data.
 h.ctx.state=state;vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);
 vm.runInContext("answer(2)",ctx);
 assert.equal(state.mistakes.length,1);
 assert.deepEqual(JSON.parse(JSON.stringify(state.mistakes[0].options)),q[2]);
 assert.equal(state.mistakes[0].correctIndex,0);
 assert.equal(api.valid(state.mistakes[0]),true);
 ctx.quiz={qs:[q],index:0,score:0,answered:false,wrong:[],skill:"mixed",mistakeReview:true};
 vm.runInContext("answer(0)",ctx);
 assert.equal(ctx.quiz.score,1);
 assert.equal(state.mistakes.length,0);
 assert.equal(state.attempts,2);
});
test("new review panel is local, offline and accessible without changing the user database",()=>{
 for(const id of ["n5MistakeLab","n5MistakeHeading","n5MistakeCount","n5MistakeSkill","n5MistakeStart","n5MistakeLegacy"]){
  assert.equal((html.match(new RegExp('id="'+id+'"',"g"))||[]).length,1);
 }
 assert.ok(html.indexOf('src="js/n5-listening-dialogue.js"')<html.indexOf('src="js/app.js"'));
 assert.ok(html.indexOf('src="js/n5-mistake-review.js"')>html.indexOf('src="js/app.js"'));
 for(const path of ["js/n5-listening-dialogue.js","js/n5-mistake-review.js","css/n5-mistake-review.css"]){
  assert.ok(sw.includes('"./'+path+'"'),path);
 }
 assert.match(sw,/const CACHE = "n5quest-v(?:5[2-9]|[6-9][0-9]|[1-9][0-9]{2,})"/);
 assert.match(app.slice(app.indexOf("function save()"),app.indexOf("function defaults()")),/n5QuestMistakeReview\?\.render/);
 assert.doesNotMatch(mistakeSource,/localStorage|Supabase|fetch\s*\(/);
 assert.match(read("css/n5-mistake-review.css"),/focus-visible/);
 assert.match(read("css/n5-mistake-review.css"),/data-theme="dark"/);
});
