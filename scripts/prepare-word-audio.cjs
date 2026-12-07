/* Download only exact pinned native recordings. No upstream code execution. */
"use strict";
const fs=require("node:fs/promises"),path=require("node:path"),crypto=require("node:crypto");
const lock=require("../data/word-audio-lock.json"),root=path.resolve(__dirname,"../www/assets/word-audio");
const hash=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
async function copy(r){
 if(!/^lib\/mp3\/[^/\\]+\.mp3$/u.test(r.path)||!/^[a-f0-9]{40}$/.test(r.sha)||!Number.isInteger(r.size)||r.size<100||r.size>250000)throw Error("Invalid audio lock entry");
 const dest=path.join(root,r.sha+".mp3");let bytes=await fs.readFile(dest).catch(()=>null);
 if(!bytes||bytes.length!==r.size||hash(bytes)!==r.sha){
 const url="https://raw.githubusercontent.com/"+lock.source+"/"+lock.ref+"/"+r.path.split("/").map(encodeURIComponent).join("/");
 let error;
 for(let attempt=0;attempt<3;attempt++){try{const res=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(30000)});if(!res.ok)throw Error("HTTP "+res.status);bytes=Buffer.from(await res.arrayBuffer());if(bytes.length!==r.size||hash(bytes)!==r.sha)throw Error("Integrity mismatch");error=null;break;}catch(e){error=e;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)));}}
 if(error)throw Error(r.word+" "+r.reading+": "+error.message);
 }
 if(bytes.length!==r.size||hash(bytes)!==r.sha)throw Error("Audio integrity mismatch "+r.sha);
 await fs.writeFile(dest,bytes);
}
(async()=>{if(lock.source!=="tofugu/japanese-vocabulary-pronunciation-audio"||lock.ref!=="9725e0e7d628ab616e8b14e126d3daa33eba8d36"||lock.records.length!==745)throw Error("Unexpected recording set");
 await fs.mkdir(root,{recursive:true});for(let i=0;i<lock.records.length;i+=16){await Promise.all(lock.records.slice(i,i+16).map(copy));if(i%160===0)console.log("Audio clips verified: "+Math.min(i+16,lock.records.length));}
 console.log("Verified "+lock.records.length+" native vocabulary recordings.");
})().catch(e=>{console.error(e);process.exitCode=1;});
