/* Build-only import of authentic Japanese recordings. No upstream code is executed.
 * WaniKani/Tofugu CC BY-SA 4.0; pinned Git tree + byte count + Git blob SHA-1.
 * Only exact spelling/reading matches; ambiguous bare spellings never select a random reading.
 */
"use strict";
const fs=require("node:fs/promises"),path=require("node:path"),crypto=require("node:crypto");
const ROOT=path.resolve(__dirname,".."),JS=path.join(ROOT,"www/js"),OUT=path.join(ROOT,"www/assets/recorded");
const SOURCE="tofugu/japanese-vocabulary-pronunciation-audio",REF="9725e0e7d628ab616e8b14e126d3daa33eba8d36";
const normalize=s=>String(s??"").normalize("NFC").trim();
const kana=s=>normalize(s).replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const japanese=s=>s.length<=120&&/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(s)&&/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々〆〇・〜～。、！？!?…「」『』（）() 0-9]+$/u.test(s);
const splitReadings=s=>normalize(s).split(/[・·/／,、;；]/).map(x=>kana(x.trim())).filter(x=>/^[ぁ-ゖー]+$/u.test(x));
const blobHash=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
const sha256=b=>crypto.createHash("sha256").update(b).digest("hex");
const pairKey=(word,reading)=>normalize(word)+"|"+kana(reading);
function extract(sources){
 const words=new Set(),readings=new Map(),phrases=new Set();
 const add=x=>{x=normalize(x);if(!japanese(x))return;words.add(x);if(/[。！？!?]/u.test(x))phrases.add(x);};
 for(const source of sources){
  const quotes=/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/gu;
  for(const m of source.matchAll(quotes)){
   let x;try{x=m[0][0]==='"'?JSON.parse(m[0]):m[0].slice(1,-1);}catch{continue;}
   add(x);
   // Extract individual spoken sentences and role-delimited turns for coverage reporting.
   for(const turn of x.split(/(?:^|[。！？!?]\s*|\n)\s*(?:男|女|男性|女性|店員|客|先生|学生|母|父|子|兄|姉|弟|妹|友達|駅員|医者|看護師|アナウンス|A|B)[：:]/u)){
    if(japanese(normalize(turn)))add(turn);
   }
   for(const sentence of x.match(/[^。！？!?\n：:]+[。！？!?]/gu)||[])add(sentence);
  }
  for(const m of source.matchAll(/\[\s*"([^"\\]+)"\s*,\s*"([^"\\]+)"\s*,\s*"[^"\\]*[А-Яа-яЁё][^"\\]*"/gu)){
   const word=normalize(m[1]),rs=splitReadings(m[2]);
   if(japanese(word)&&rs.length){if(!readings.has(word))readings.set(word,new Set());for(const r of rs)readings.get(word).add(r);}
  }
 }
 return {words,readings,phrases};
}
function select(tree,targets){
 const byWord=new Map();
 for(const e of tree){
  if(e.type!=="blob"||!/^lib\/mp3\/[^/]+\.mp3$/u.test(e.path)||!(/^[0-9a-f]{40}$/).test(e.sha)||!Number.isInteger(e.size)||e.size<100||e.size>500000)continue;
  const m=e.path.match(/^lib\/mp3\/(.+?)【([^】]+)】\.mp3$/u);if(!m)continue;
  const word=normalize(m[1]),reading=kana(m[2]);if(!targets.words.has(word)||!japanese(word)||!(/^[ぁ-ゖー]+$/u).test(reading))continue;
  if(!byWord.has(word))byWord.set(word,new Map());
  const variants=byWord.get(word);if(!variants.has(reading))variants.set(reading,e);
 }
 const records=[],plain=Object.create(null),pairs=Object.create(null);
 for(const [word,variants] of [...byWord].sort((a,b)=>a[0].localeCompare(b[0],"ja"))){
  const known=targets.readings.get(word);
  for(const [reading,e] of variants){
   if(known&&!known.has(reading))continue;
   const file=e.sha+".mp3";records.push({word,reading,file,sourcePath:e.path,sha:e.sha,size:e.size});
   pairs[pairKey(word,reading)]=file;
   if(variants.size===1&&(!known||known.size===1))plain[word]=file;
  }
 }
 return {records,plain,pairs};
}
async function response(url,max){
 const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(30000),headers:{"User-Agent":"N5-Quest-Audio-Pack/1.0"}});
 if(!r.ok)throw Error("HTTP "+r.status+" for "+url);
 const size=Number(r.headers.get("content-length"));if(size>max)throw Error("Oversized response");
 const chunks=[];let total=0;for await(const chunk of r.body){total+=chunk.length;if(total>max)throw Error("Oversized response");chunks.push(Buffer.from(chunk));}return Buffer.concat(chunks);
}
async function prepare(){
 const names=(await fs.readdir(JS)).filter(x=>x.endsWith(".js")&&x!=="n5-recorded-index.js");
 const targets=extract(await Promise.all(names.map(n=>fs.readFile(path.join(JS,n),"utf8"))));
 const tree=JSON.parse(await response("https://api.github.com/repos/"+SOURCE+"/git/trees/"+REF+"?recursive=1",16*1024*1024));
 if(tree.truncated||!Array.isArray(tree.tree))throw Error("Incomplete source tree");
 const pack=select(tree.tree,targets);
 if(pack.records.length<50||pack.records.length>4000)throw Error("Unexpected recording coverage: "+pack.records.length);
 await fs.mkdir(OUT,{recursive:true});
 const unique=[...new Map(pack.records.map(r=>[r.file,r])).values()];
 for(let i=0;i<unique.length;i+=8)await Promise.all(unique.slice(i,i+8).map(async r=>{
  const dest=path.join(OUT,r.file);let bytes=await fs.readFile(dest).catch(()=>null);
  if(!bytes||bytes.length!==r.size||blobHash(bytes)!==r.sha){
   bytes=await response("https://raw.githubusercontent.com/"+SOURCE+"/"+REF+"/"+r.sourcePath.split("/").map(encodeURIComponent).join("/"),500000);
  }
  if(bytes.length!==r.size||blobHash(bytes)!==r.sha)throw Error("Recording integrity failed: "+r.sourcePath);
  await fs.writeFile(dest,bytes);r.sha256=sha256(bytes);
 }));
 const hashes=new Map(unique.map(r=>[r.file,r.sha256]));
 for(const r of pack.records)r.sha256=hashes.get(r.file);
 const index={plain:pack.plain,pairs:pack.pairs,sentences:{}};
 await fs.writeFile(path.join(JS,"n5-recorded-index.js"),"window.n5QuestRecordedIndex="+JSON.stringify(index).replace(/</g,"\\u003c")+";\n");
 const coverage={source:SOURCE,ref:REF,license:"CC BY-SA 4.0",recordings:pack.records,coverage:{wordCandidates:targets.words.size,matchedSpellings:Object.keys(pack.plain).length,matchedReadingPairs:Object.keys(pack.pairs).length,uniqueFiles:unique.length,sentenceCandidates:targets.phrases.size,recordedSentences:0},sentenceTargets:[...targets.phrases].sort(),unmatched:[...targets.words].filter(w=>!Object.hasOwn(pack.plain,w)&&!pack.records.some(r=>r.word===w)).sort()};
 await fs.writeFile(path.join(OUT,"manifest.json"),JSON.stringify(coverage,null,2)+"\n");
 await fs.writeFile(path.join(OUT,"NOTICE.txt"),"Japanese vocabulary pronunciation audio by Tofugu and WaniKani. CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/ . Unmodified recordings; filenames renamed for local storage. Original source: https://github.com/"+SOURCE+"/tree/"+REF+" . Per-file attribution and checksums: manifest.json.\n");
 console.log("Verified Japanese recording pack:",JSON.stringify(coverage.coverage));
}
module.exports={normalize,kana,splitReadings,pairKey,extract,select,blobHash};
if(require.main===module)prepare().catch(e=>{console.error(e);process.exitCode=1;});
