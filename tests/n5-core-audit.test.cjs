"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const root=path.join(__dirname,"../www"),read=p=>fs.readFileSync(path.join(root,p),"utf8");
const window={};vm.runInNewContext(read("js/n5-vocab-expansion.js"),{window});vm.runInNewContext(read("js/n5-mock-exam.js"),{window});
const audit=window.n5QuestCoreAudit;
test("core audit fills missing common words without replacing existing cards or lesson IDs",()=>{
 assert.equal(audit.words.length,101);
 const legacy=new Set([...window.n5QuestVocabExpansion.words,...window.n5QuestCurriculumGaps.words].map(w=>w[0]));
 const app=read("js/app.js");
 for(const match of app.matchAll(/words:(\[\[.*?\]\]),grammar:/g))for(const w of JSON.parse(match[1]))legacy.add(w[0]);
 for(const key of ["stage3Themes","extraVocab","stage3Vocab","stage3BonusVocab"]){const m=app.match(new RegExp("const "+key+"=(\\[.*?\\]);","s"));if(m)for(const w of (key==="stage3Themes"?JSON.parse(m[1]).flatMap(t=>t.words):JSON.parse(m[1])))legacy.add(w[0]);}
 assert.equal(legacy.size,955);for(const w of audit.words){assert.ok(!legacy.has(w[0]),w[0]);assert.equal(w.length,4);legacy.add(w[0]);}
 assert.equal(legacy.size,1056);assert.equal(audit.guide.length,60);assert.ok(audit.guide.every(g=>g.ruleEn&&g.ruleJa&&g.ruleRu));
 assert.match(app,/extraGrammar\.push\(\[g.example,g.ru,g.ruleRu\]\)/);
});
test("45 Japanese-only vocabulary items cover context and paraphrase, with NAT subtype quotas",()=>{
 assert.equal(audit.vocab.length,45);assert.equal(new Set(audit.vocab.map(q=>q[0])).size,45);
 for(const q of audit.vocab){assert.equal(new Set(q[2]).size,4);assert.equal(q[2][q[3]],q[1]);assert.ok(q[7].ru&&q[7].ja);}
 const synthetic=key=>Array.from({length:80},(_,i)=>[key+i,"a",["a","b","c","d"],0,"explanation",null,{section:key}]);
 const pools={vocab:audit.vocab,kanji:synthetic("kanji"),grammar:synthetic("grammar"),reading:synthetic("reading"),listening:synthetic("listening")};
 for(let i=1;i<=10;i++){const q=window.n5QuestMock.build("nat",i,pools).questions;assert.equal(q.filter(x=>x[6].kind==="context").length,6);assert.equal(q.filter(x=>x[6].kind==="paraphrase").length,3);}
});
