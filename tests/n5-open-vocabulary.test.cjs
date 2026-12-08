"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),cp=require("node:child_process");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const window={};vm.runInNewContext(read("www/js/n5-open-vocabulary.js"),{window});
const api=window.n5QuestOpenVocabulary;
test("OpenJLPT reference is complete and new words have Russian and English glosses",()=>{
 assert.equal(api.reference.length,674);assert.equal(api.candidates.length,129);
 assert.equal(new Set(api.reference.map(r=>r[2])).size,674);
 for(const r of api.candidates)assert.ok(r.every(Boolean));
 assert.equal(api.gloss["せっけん"][0],"soap");
 assert.match(read("www/assets/vocabulary/NOTICE.txt"),/CC BY-SA 4.0/);
});
test("already known written forms and reviewed same-reading spellings are not duplicated",()=>{
 const existing=[["椅子","いす · isu","стул"],["橋","はし","мост"],["足","あし","нога"]];
 const added=api.additions(existing);
 assert.ok(!added.some(r=>r[0]==="いす"||r[0]==="足"));
 assert.ok(added.some(r=>r[0]==="はし"));
 assert.equal(existing.length,3);
});
test("compare complete production SRS bank with the reference; report missing spellings and reading gaps",()=>{
 const bank=JSON.parse(cp.execFileSync(process.execPath,["scripts/collect-audio-targets.cjs"],{cwd:root,encoding:"utf8",maxBuffer:16*1024*1024})).vocab;
 const rows=bank.map(w=>[w.word,w.raw||w.readings.join(" / ")]);
 const audit=api.coverage(rows);
 console.log("OpenJLPT N5 audit:",JSON.stringify({totalWords:bank.length,source:audit.source,exactSpelling:audit.matched,reviewedVariants:audit.variants.length,missing:audit.missing,readingReview:audit.readingReview}));
 assert.equal(audit.missing.length,0,JSON.stringify(audit.missing));
 assert.equal(audit.readingReview.length,0,JSON.stringify(audit.readingReview));
 assert.equal(new Set(bank.map(w=>w.word)).size,bank.length);
});
test("vocabulary module loads before main app and is cached offline",()=>{
 const h=read("www/index.html"),sw=read("www/sw.js"),app=read("www/js/app.js");
 assert.ok(h.indexOf('src="js/n5-open-vocabulary.js"')<h.indexOf('src="js/app.js"'));
 assert.match(sw,/n5-open-vocabulary\.js/);
 assert.match(app,/n5OpenVocabAdded/);assert.match(app,/n5QuestOpenVocabulary\?\.gloss/);
});

test("reviewed readings preserve IDs and distinguish date and duration",()=>{
 const original=["一日","ついたち","первое число месяца"],row=api.corrected(original);
 assert.equal(row[0],original[0]);assert.equal(row[1],"ついたち / いちにち");assert.equal(original[1],"ついたち");
 assert.equal(api.hint("一月","ひとつき","ru"),"один месяц");
 assert.equal(api.hint("一月","いちがつ","en"),"January");
 assert.equal(api.corrected(["ありがとう","arigatou","спасибо"])[1],"ありがとう");
});
