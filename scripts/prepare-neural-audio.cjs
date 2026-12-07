/* Run only at build time with a local pinned VOICEVOX engine. No paid API. */
"use strict";
const fs=require("node:fs/promises"),path=require("node:path"),os=require("node:os"),{execFileSync}=require("node:child_process"),{collect}=require("./neural-audio-plan.cjs");
const root=path.join(__dirname,"../www"),out=path.join(root,"assets/neural-audio"),origin="http://127.0.0.1:50021";
async function request(p,body){const r=await fetch(origin+p,{method:"POST",headers:{"Content-Type":"application/json"},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(120000)});if(!r.ok)throw Error("VOICEVOX "+r.status+" "+p.split("?")[0]);return r;}
async function main(){
 const plan=collect(),smoke=process.argv.includes("--smoke"),selected=smoke?[plan.files.find(x=>x.voice===2),plan.files.find(x=>x.voice===3&&x.text.length>10)].filter(Boolean):plan.files;
 if(!plan.files.length||plan.files.length>5000||(smoke&&selected.length!==2))throw Error("Unexpected neural audio plan");
 const speakers=await (await fetch(origin+"/speakers",{signal:AbortSignal.timeout(20000)})).json();
 for(const [id,name] of [[2,"四国めたん"],[3,"ずんだもん"]])if(!speakers.some(s=>s.name===name&&s.styles.some(t=>t.id===id)))throw Error("Unexpected voice style "+id);
 await fs.mkdir(out,{recursive:true});const tmp=await fs.mkdtemp(path.join(os.tmpdir(),"n5-speech-"));
 try{let i=0;for(const item of selected){const target=path.join(out,item.id+".mp3");
  const exists=await fs.stat(target).catch(()=>null);
  if(!exists||exists.size<100){
   const q=await (await request("/audio_query?"+new URLSearchParams({text:item.text,speaker:String(item.voice)}))).json();
   q.speedScale=1;q.prePhonemeLength=.12;q.postPhonemeLength=.14;q.outputSamplingRate=24000;q.outputStereo=false;
   const wave=Buffer.from(await (await request("/synthesis?speaker="+item.voice,q)).arrayBuffer());
   if(wave.length<100||wave.toString("ascii",0,4)!=="RIFF")throw Error("Invalid WAV");
   const wav=path.join(tmp,"clip.wav");await fs.writeFile(wav,wave);
   execFileSync("ffmpeg",["-hide_banner","-loglevel","error","-y","-i",wav,"-codec:a","libmp3lame","-b:a","64k",target],{stdio:"inherit"});
  }
  if(++i%50===0)console.log("Prepared "+i+"/"+selected.length+" neural clips");
 }
 const ids=new Set(selected.map(x=>x.id)),entries=plan.entries.filter(x=>ids.has(x[1]));
 if(!smoke)await fs.writeFile(path.join(root,"js/n5-neural-audio-index.js"),"window.n5QuestNeuralAudioIndex="+JSON.stringify(entries)+";\n");
 console.log("NEURAL_AUDIO "+JSON.stringify({smoke,clips:selected.length,keys:entries.length,stats:plan.stats}));
 }finally{await fs.rm(tmp,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
