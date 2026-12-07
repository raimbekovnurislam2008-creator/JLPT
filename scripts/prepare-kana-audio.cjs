/* Vendor ONLY the reviewed, pinned audio blobs; no upstream code is executed.
 * Expected Git blob SHA-1 and byte length are checked before writing every MP3. */
"use strict";
const fs=require("node:fs/promises"),path=require("node:path"),crypto=require("node:crypto");
const manifest=require("../data/kana-audio-lock.json"),root=path.resolve(__dirname,"../www/assets/kana");
const blobHash=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
async function prepare(){
 if(manifest.source!=="arsalan-anwari/kana-trainer"||manifest.ref!=="88cbdb0ae60b3bb821d4f0cd4961199990998521"||manifest.records.length!==104)throw Error("Unexpected audio source");
 for(let i=0;i<manifest.records.length;i+=8)await Promise.all(manifest.records.slice(i,i+8).map(async rec=>{
  if(!/^(seion|dakuon|handakuon|yoon)\/[a-z]+\.mp3$/.test(rec.path)||!(/^[a-f0-9]{40}$/).test(rec.sha)||!Number.isInteger(rec.size)||rec.size<=0||rec.size>100000)throw Error("Invalid locked record");
  const dest=path.join(root,rec.path);
  let bytes=await fs.readFile(dest).catch(()=>null);
  if(!bytes||bytes.length!==rec.size||blobHash(bytes)!==rec.sha){
   const url="https://raw.githubusercontent.com/"+manifest.source+"/"+manifest.ref+"/data/audio/"+rec.path;
   const response=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(30000)});
   if(!response.ok)throw Error("Kana audio HTTP "+response.status+" "+rec.path);
   bytes=Buffer.from(await response.arrayBuffer());
  }
  if(bytes.length!==rec.size||blobHash(bytes)!==rec.sha)throw Error("Kana audio integrity check failed: "+rec.path);
  await fs.mkdir(path.dirname(dest),{recursive:true});await fs.writeFile(dest,bytes);
 }));
 console.log("Verified and packaged "+manifest.records.length+" kana audio clips.");
}
prepare().catch(e=>{console.error(e);process.exitCode=1;});
