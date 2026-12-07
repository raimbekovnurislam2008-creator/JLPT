"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8"),sha="a".repeat(64);
test("extra recordings require exact written form and explicit reading; cancellation is safe",async()=>{
 const window={n5QuestRecordedIndex:{plain:{"学校":sha+".mp3"},pairs:{"生|せい":sha+".mp3"},sentences:{"今日は雨です。":sha+".mp3"}}},clips=[];
 class Audio{constructor(url){this.url=url;this.handlers={};clips.push(this);}addEventListener(k,f){this.handlers[k]=f;}play(){return Promise.resolve();}pause(){this.paused=true;}}
 vm.runInNewContext(read("www/js/n5-recorded-audio.js"),{window,Audio,setTimeout,clearTimeout});const a=window.n5QuestRecordedAudio;
 assert.equal(a.lookup("生"),null);assert.equal(a.lookup("生","セイ"),sha+".mp3");assert.equal(a.lookup("生","なま"),null);
 const p=a.play("学校",.8);assert.equal(clips[0].playbackRate,.8);
 const q=a.play("今日は雨です。");assert.equal(await p,"canceled");assert.equal(clips[0].paused,true);clips[1].handlers.ended();assert.equal(await q,"ended");
});
test("reading sample remains distinct from exact word audio",async()=>{
 const key="読|よむ",window={n5QuestRecordedIndex:{plain:{},pairs:{},sentences:{},readingSamples:{[key]:sha+".mp3"},readingSampleLabels:{[key]:"読む"}}},clips=[];
 class Audio{constructor(url){this.url=url;this.handlers={};clips.push(this);}addEventListener(k,f){this.handlers[k]=f;}play(){return Promise.resolve();}pause(){}}
 vm.runInNewContext(read("www/js/n5-recorded-audio.js"),{window,Audio,setTimeout,clearTimeout});const a=window.n5QuestRecordedAudio;
 assert.equal(a.lookup("読","よむ"),null);assert.equal(a.sample("読","よむ").label,"読む");assert.equal(a.sample("読","どく"),null);
 const done=a.playReadingSample("読",.8,"よむ");assert.equal(clips[0].playbackRate,.8);clips[0].handlers.ended();assert.equal(await done,"ended");
});
test("listening bank activates only tasks with exact recorded audio",()=>{
 const window={n5QuestRecordedAudio:{lookup:()=>null}};
 vm.runInNewContext(read("www/js/n5-native-listening.js"),{window});assert.equal(window.n5QuestNativeListening.listening.length,0);
 window.n5QuestRecordedAudio.lookup=t=>t==="郵便局は駅のそばにあります。"?sha+".mp3":null;
 vm.runInNewContext(read("www/js/n5-native-listening.js"),{window});const rows=window.n5QuestNativeListening.listening;
 assert.equal(rows.length,1);assert.equal(rows[0].opts[rows[0].correct],"駅のそば");assert.equal(rows[0].recorded,true);
});
test("generated extra audio pack has complete local files and verifiable provenance",()=>{
 const dir=path.join(root,"www/assets/recorded"),file=path.join(dir,"manifest.json");
 if(!fs.existsSync(file)){assert.notEqual(process.env.N5_REQUIRE_EXTRA_AUDIO,"1","Build must include the additional audio pack");return;}
 const manifest=JSON.parse(fs.readFileSync(file,"utf8")),window={};vm.runInNewContext(read("www/js/n5-recorded-index.js"),{window});
 const records=new Map(manifest.records.map(r=>[r.file,r]));
 for(const [key,group] of Object.entries(window.n5QuestRecordedIndex))if(!["readingSampleLabels","compoundExampleLabels","compoundExampleReadings"].includes(key))for(const name of Object.values(group))assert.ok(records.has(name),name);
 for(const r of records.values()){
  assert.match(r.file,/^[a-f0-9]{64}\.(?:mp3|wav)$/);const b=fs.readFileSync(path.join(dir,r.file));
  assert.equal(b.length,r.size);assert.equal(crypto.createHash("sha256").update(b).digest("hex"),r.sha256);
  if(r.source==="Lingua Libre"){assert.match(r.license,/^https:\/\/creativecommons\.org\/(?:licenses\/(?:by|by-sa)\/|publicdomain\/zero\/)/);assert.equal(crypto.createHash("sha1").update(b).digest("hex"),r.sourceSHA1);assert.ok(["Higa4","Fukujinzuke"].includes(r.speaker));if(r.reviewedSourceChecksum)assert.equal(crypto.createHash(r.reviewedSourceChecksum.length===64?"sha256":"sha1").update(b).digest("hex"),r.reviewedSourceChecksum);}else if(r.source==="Lingua Libre adaptation"){assert.match(r.license,/^https:\/\/creativecommons\.org\/(?:licenses\/(?:by|by-sa)\/|publicdomain\/zero\/)/);assert.ok(["Higa4","Fukujinzuke"].includes(r.speaker));assert.match(r.originalSourceSHA1,/^[a-f0-9]{40}$/);assert.equal(r.adaptationBy,"Kitsunebi");assert.ok(Number.isInteger(r.reviewedPageRevision));assert.match(r.sourceUrl,/^https:\/\/www\.kitsunebi\.study\/audio\/[a-f0-9]{12}\.mp3$/);}else if(r.source==="Tatoeba"){assert.match(r.license,/^https:\/\/creativecommons\.org\/(?:licenses\/(?:by|by-sa)\/|publicdomain\/zero\/)/);assert.equal(r.nativeLevel,"self-reported 5");assert.ok(r.speaker);assert.match(r.sourceUrl,/^https:\/\/tatoeba\.org\/audio\/download\/\d+$/);}else assert.equal(r.license,r.source==="Tofugu and WaniKani"?"https://creativecommons.org/licenses/by-sa/4.0/":"https://creativecommons.org/licenses/by/4.0/");assert.ok(r.attributionUrl);if(r.source==="Tofugu and WaniKani")assert.equal(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),r.gitBlobSHA1);
 }
 assert.ok(manifest.coverage.additionalWordPairs>0);assert.ok(manifest.coverage.newListeningTasks>=63);
 assert.equal(manifest.coverage.existingWordRecords,745);
 assert.ok(manifest.coverage.coveredLegacyPairs>=773,"Audio coverage must not regress below Beta 10044");
 for(const category of ["vocab","kanji"]){const c=manifest.productionCoverage[category];assert.equal(c.coveredReadingPairs+c.missingReadingPairs.length,c.readingPairs);assert.ok(Array.isArray(c.entriesWithoutKanaReading));}
 const l=manifest.productionCoverage.listening;assert.equal(l.exactFullScriptRecordings+l.missingFullScripts.length,l.uniqueScripts);
 assert.match(fs.readFileSync(path.join(dir,"NOTICE.txt"),"utf8"),/Kanji alive.*TUFS/);
});

test("native coverage agrees with actual runtime lookup for every known reading",()=>{
 const file=path.join(root,"www/assets/recorded/manifest.json");
 if(!fs.existsSync(file))return;
 const manifest=JSON.parse(fs.readFileSync(file,"utf8")),window={};
 for(const name of ["n5-word-audio-index","n5-word-audio","n5-recorded-index","n5-recorded-audio"])vm.runInNewContext(read("www/js/"+name+".js"),{window});
 const banks=JSON.parse(require("node:child_process").execFileSync(process.execPath,[path.join(root,"scripts/collect-audio-targets.cjs")],{encoding:"utf8"}));
 for(const category of ["vocab","kanji"]){
  const pairs=new Map(banks[category].flatMap(w=>w.readings.map(r=>[JSON.stringify([w.word,r]),[w.word,r]])));
  const covered=[...pairs.values()].filter(([w,r])=>window.n5QuestWordAudio.find(w,r)||window.n5QuestRecordedAudio.lookup(w,r));
  assert.equal(covered.length,manifest.productionCoverage[category].coveredReadingPairs,category);
 }
 const samples=window.n5QuestRecordedIndex.readingSamples||{};
 assert.equal(Object.keys(samples).length,manifest.productionCoverage.kanji.additionalReadingSamples);
 assert.equal(manifest.productionCoverage.kanji.coveredWithReadingSamples,manifest.productionCoverage.kanji.coveredReadingPairs+Object.keys(samples).length);
 for(const key of Object.keys(samples)){const [w,r]=key.split("|");assert.ok(!window.n5QuestRecordedAudio.lookup(w,r));assert.ok(!window.n5QuestWordAudio.find(w,r));assert.ok(window.n5QuestRecordedAudio.sample(w,r));}
 const compounds=window.n5QuestRecordedIndex.compoundExampleLabels||{};
 assert.equal(Object.keys(compounds).length,manifest.productionCoverage.kanji.compoundExamples);
 assert.ok(Object.keys(compounds).length>=35,"Missing contextual kanji recordings");
 for(const key of Object.keys(compounds)){const [w,r]=key.split("|");const ex=window.n5QuestRecordedAudio.compound(w,r);assert.ok(ex,key);assert.ok(ex.word.includes(w));assert.ok(ex.reading.includes(r));assert.ok(window.n5QuestWordAudio.find(ex.word,ex.reading)||window.n5QuestRecordedAudio.lookup(ex.word,ex.reading));}
 const requests=JSON.parse(fs.readFileSync(path.join(root,"www/assets/recorded/recording-requests.json"),"utf8"));
 assert.equal(new Set(requests.map(r=>r.id)).size,requests.length);
 assert.equal(requests.length,["vocab","kanji"].reduce((n,k)=>n+manifest.productionCoverage[k].missingReadingPairs.length+manifest.productionCoverage[k].entriesWithoutKanaReading.length,0)+manifest.productionCoverage.listening.missingFullScripts.length);
});

test("TUFS exact matching handles spelling variants but rejects unrelated homophones and ambiguous readings",()=>{
 const child=require("node:child_process");
 const py=process.platform==="win32"?"python":"python3";
 const script=[
 'import runpy',
 'm=runpy.run_path("scripts/prepare-extra-audio.py")',
 'rows=[{"lang":"ja","wid":"1297","lemma":"あちら","comment":"【よみ】; あちら;【意味 】; that way"},{"lang":"ja","wid":"679","lemma":"かばん","comment":"【よみ】; かばん;【意味】; bag"},{"lang":"ja","wid":"1670","lemma":"四","comment":"【よみ】; し／よん;【意味】; four"},{"lang":"ja","wid":"12","lemma":"秋","comment":"【よみ】; あき;【意味】; autumn"}]',
 'wanted={("あちら","あちら"),("鞄","かばん"),("四","し"),("空き","あき")}',
 'assert m["tufs_vocab_candidates"](rows,wanted)=={("あちら","あちら"):[("1297","あちら")],("鞄","かばん"):[("679","かばん")]}'
 ].join("\n");
 const p=child.spawnSync(py,["-B","-c",script],{cwd:root,encoding:"utf8"});
 if(p.error?.code==="ENOENT"&&!process.env.N5_REQUIRE_EXTRA_AUDIO)return;
 assert.equal(p.status,0,p.stderr||String(p.error||""));
});

test("Tatoeba fallback rejects mismatched transcripts, non-native speakers and restricted licenses",()=>{
 const child=require("node:child_process");
 const py=process.platform==="win32"?"python":"python3";
 const script=[
 'import runpy',
 'm=runpy.run_path("scripts/prepare-extra-audio.py")',
 'native=[["jpn","5","native"],["jpn","3","learner"]]',
 'sentences=[["1","jpn","水を飲みます。","author"],["2","jpn","水を飲みますか。","author"]]',
 'audio=[["1","10","native","CC BY 4.0","credit"],["1","11","learner","CC BY 4.0",""],["1","12","native","CC BY-NC 4.0",""],["2","13","native","CC BY 4.0",""],["1","14","native","",""]]',
 'r=m["tatoeba_candidates"]({"水を飲みます。"},native,sentences,audio)',
 'assert list(r)==["水を飲みます。"] and [x[1] for x in r["水を飲みます。"]]==["10"]'
 ].join("\n");
 const p=child.spawnSync(py,["-B","-c",script],{cwd:root,encoding:"utf8"});
 if(p.error?.code==="ENOENT"&&!process.env.N5_REQUIRE_EXTRA_AUDIO)return;
 assert.equal(p.status,0,p.stderr||String(p.error||""));
});

test("kanji examples expand audio search without modifying the actual curriculum denominator",()=>{
 const child=require("node:child_process");
 const py=process.platform==="win32"?"python":"python3";
 const script=[
 'import runpy',
 'm=runpy.run_path("scripts/prepare-extra-audio.py")',
 'words={"水":{"みず"},"読":{"よむ","どく"}}',
 'banks={"kanji":[{"word":"読","readings":["よむ","どく"]},{"word":"近","readings":["きん","ちかい"]}]}',
 'out=m["supplemental_targets"](words,banks)',
 'assert out["読む"]=={"よむ"} and out["読書"]=={"どくしょ"}',
 'assert out["近い"]=={"ちかい"} and out["近所"]=={"きんじょ"}',
 'assert "学校" not in out and words=={"水":{"みず"},"読":{"よむ","どく"}}',
 'out["水"].add("すい")',
 'assert words["水"]=={"みず"}'
 ].join("\n");
 const p=child.spawnSync(py,["-B","-c",script],{cwd:root,encoding:"utf8"});
 if(p.error?.code==="ENOENT"&&!process.env.N5_REQUIRE_EXTRA_AUDIO)return;
 assert.equal(p.status,0,p.stderr||String(p.error||""));
});

test("strict recorded listening never substitutes system speech on missing or broken clips",async()=>{
 const banner={textContent:""},document={querySelector:s=>s==="#appNotice"?banner:null};
 let synthetic=0,played=0,available=true,status="error";
 const window={speechSynthesis:{cancel(){},speak(){synthetic++;}},n5QuestRecordedAudio:{stop(){},lookup(){return available?"clip":null;},async play(){played++;return status;}}};
 vm.runInNewContext(read("www/js/japanese-voice.js"),{window,document,console});
 assert.equal(await window.n5QuestVoice.speakRecorded("水を飲みます。"),false);
 assert.match(banner.textContent,/Запись недоступна/);
 available=false;
 assert.equal(await window.n5QuestVoice.speakRecorded("水を飲みます。"),false);
 assert.equal(played,1);
 available=true;status="ended";
 assert.equal(await window.n5QuestVoice.speakRecorded("水を飲みます。"),true);
 assert.equal(played,2);assert.equal(synthetic,0);
});
test("ordinary listening prioritizes a complete native session, leaving the full bank available",()=>{
 const app=read("www/js/app.js");
 const start=app.indexOf("function makeSkillQuestions("),end=app.indexOf("function localizeQuizBank(",start);
 assert.ok(start>=0&&end>start);
 let bank=Array.from({length:20},(_,i)=>["question","","",0,"",{audio:"clip"+i,recorded:i>=5}]);
 const ctx={window:{},shuffledQuizArray:x=>x,listeningPracticeQuestions:()=>bank};
 vm.createContext(ctx);vm.runInContext(app.slice(start,end),ctx);
 const native=vm.runInContext('makeSkillQuestions("listening")',ctx);
 assert.equal(native.length,12);assert.ok(native.every(q=>q[5].recorded));
 bank=bank.map((q,i)=>[...q.slice(0,5),{...q[5],recorded:i>=15}]);
 const fallback=vm.runInContext('makeSkillQuestions("listening")',ctx);
 assert.equal(fallback.length,12);assert.equal(fallback[0][5].audio,"clip0");
 assert.equal(bank.length,20);
});

test("native dialogue playback requires every exact sentence and preserves speaker order",async()=>{
 const clips=new Set(["駅はどこですか。","右です。","ありがとうございます。"]),played=[];
 const window={n5QuestRecordedAudio:{lookup:s=>clips.has(s)?"clip":null},n5QuestVoice:{speakRecorded:async s=>{played.push(s);return true;}}};
 vm.runInNewContext(read("www/js/n5-listening-dialogue.js"),{window,setTimeout:f=>f()});
 const d=window.n5QuestListening,script="A：駅はどこですか。B：右です。A：ありがとうございます。";
 assert.equal(d.recordingPlan(script).kind,"assembled");
 assert.equal(d.recordingPlan("駅はどこですか。").kind,"full");
 clips.delete("右です。");
 assert.equal(d.recordingPlan(script),null);
 assert.equal(await d.playRecorded(script),false);assert.equal(played.length,0);
 clips.add("右です。");
 assert.equal(await d.playRecorded(script),true);
 assert.deepEqual(played,["駅はどこですか。","右です。","ありがとうございます。"]);
});
test("build audit distinguishes complete recorded scripts from fully assembled dialogue and partial audio",()=>{
 const child=require("node:child_process"),py=process.platform==="win32"?"python":"python3";
 const script=[
 'import runpy',
 'm=runpy.run_path("scripts/prepare-extra-audio.py")',
 'banks={"vocab":[],"kanji":[],"listening":["full","dialogue","partial"],"listeningTurns":{"dialogue":[{"text":"a。b。","pieces":["a。","b。"]}],"partial":[{"text":"a。c。","pieces":["a。","c。"]}]}}',
 'index={"pairs":{},"sentences":{"full":"x","a。":"y","b。":"z"},"readingSamples":{},"compoundExampleLabels":{}}',
 'r=m["production_coverage"](banks,set(),index)["listening"]',
 'assert r["exactFullScriptRecordings"]==1 and r["assembledScriptRecordings"]==1 and r["fullyRecordedPlaybackScripts"]==2 and r["assembledScripts"]==["dialogue"]'
 ].join("\n");
 const p=child.spawnSync(py,["-B","-c",script],{cwd:root,encoding:"utf8"});
 if(p.error?.code==="ENOENT"&&!process.env.N5_REQUIRE_EXTRA_AUDIO)return;
 assert.equal(p.status,0,p.stderr||String(p.error||""));
});

test("adapted native recordings require exact kana, approved speaker, licence and original revision",()=>{
 const child=require("node:child_process"),py=process.platform==="win32"?"python":"python3";
 const script=[
 'import runpy',
 'm=runpy.run_path("scripts/prepare-extra-audio.py")',
 'base={"source":"lingualibre","speaker":"Fukujinzuke","text":"いつ","reading":"いつ","sourceFile":"LL-Q5287 (jpn)-Fukujinzuke-いつ.wav","revision":"SHA-1 "+"a"*40+", page revision 123","licence":"CC-BY-4.0","file":"abcdef012345.mp3"}',
 'rows=[dict(base),dict(base,text="いぬ",reading="いぬ",sourceFile="LL-Q5287 (jpn)-Fukujinzuke-いぬ.wav",licence="CC-BY-NC-4.0"),dict(base,text="いつも",reading="いつも",sourceFile="LL-Q5287 (jpn)-Fukujinzuke-いつも.wav",revision="unknown"),dict(base,text="犬",reading="いぬ",sourceFile="LL-Q5287 (jpn)-Fukujinzuke-犬.wav")]',
 'r=m["adapted_lingua_candidates"]({"files":rows},{"いつ","いぬ","いつも","犬"})',
 'assert list(r)==["いつ"] and r["いつ"][1]=="a"*40 and r["いつ"][3]=="https://creativecommons.org/licenses/by/4.0/"'
 ].join("\n");
 const p=child.spawnSync(py,["-B","-c",script],{cwd:root,encoding:"utf8"});
 if(p.error?.code==="ENOENT"&&!process.env.N5_REQUIRE_EXTRA_AUDIO)return;
 assert.equal(p.status,0,p.stderr||String(p.error||""));
});

test("reviewed spelling variants fill missing vocabulary only with the identical reading and preserve source credits",()=>{
 const child=require("node:child_process"),py=process.platform==="win32"?"python":"python3";
 const script=[
 'import runpy',
 'm=runpy.run_path("scripts/prepare-extra-audio.py")',
 'banks={"vocab":[{"word":"おいしい","readings":["おいしい"]},{"word":"ほしい","readings":["ほしい"]},{"word":"はし","readings":["はし"]},{"word":"明日","readings":["あした","あす"]}]}',
 'records=[{"word":"美味しい","reading":"おいしい","file":"original.mp3","license":"CC BY-SA 4.0","speaker":"speaker"},{"word":"欲しい","reading":"ほしい","file":"other.mp3"},{"word":"橋","reading":"はし","file":"bridge.mp3"},{"word":"あす","reading":"あす","file":"tomorrow.mp3"}]',
 'index={"pairs":{}}',
 'out=m["spelling_sources"]({},banks,{("ほしい","ほしい")},records,index)',
 'assert index["pairs"]=={"おいしい|おいしい":"original.mp3","明日|あす":"tomorrow.mp3"}',
 'assert out[0]["sourceSpelling"]=="美味しい" and out[0]["speaker"]=="speaker" and out[0]["license"]=="CC BY-SA 4.0"',
 'assert records[0]["word"]=="美味しい" and all(r["word"]!="はし" for r in out)'
 ].join("\n");
 const p=child.spawnSync(py,["-B","-c",script],{cwd:root,encoding:"utf8"});
 if(p.error?.code==="ENOENT"&&!process.env.N5_REQUIRE_EXTRA_AUDIO)return;
 assert.equal(p.status,0,p.stderr||String(p.error||""));
});
