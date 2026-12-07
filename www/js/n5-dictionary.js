/* Offline dictionary search and per-entry preferences.
 * Romanization is a practical kana-based search aid, not a linguistic parser.
 * Pins prioritize unintroduced cards without creating or resetting SRS records. */
(function(){"use strict";
const keys="あ い う え お か き く け こ さ し す せ そ た ち つ て と な に ぬ ね の は ひ ふ へ ほ ま み む め も や ゆ よ ら り る れ ろ わ を ん が ぎ ぐ げ ご ざ じ ず ぜ ぞ だ ぢ づ で ど ば び ぶ べ ぼ ぱ ぴ ぷ ぺ ぽ ゔ ぁ ぃ ぅ ぇ ぉ ゃ ゅ ょ".split(" ");
const values="a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po vu a i u e o ya yu yo".split(" ");
const kana=new Map(keys.map((k,i)=>[k,values[i]]));
const combos={きゃ:"kya",きゅ:"kyu",きょ:"kyo",しゃ:"sha",しゅ:"shu",しょ:"sho",ちゃ:"cha",ちゅ:"chu",ちょ:"cho",にゃ:"nya",にゅ:"nyu",にょ:"nyo",ひゃ:"hya",ひゅ:"hyu",ひょ:"hyo",みゃ:"mya",みゅ:"myu",みょ:"myo",りゃ:"rya",りゅ:"ryu",りょ:"ryo",ぎゃ:"gya",ぎゅ:"gyu",ぎょ:"gyo",じゃ:"ja",じゅ:"ju",じょ:"jo",びゃ:"bya",びゅ:"byu",びょ:"byo",ぴゃ:"pya",ぴゅ:"pyu",ぴょ:"pyo",ふぁ:"fa",ふぃ:"fi",ふぇ:"fe",ふぉ:"fo",てぃ:"ti",でぃ:"di",うぃ:"wi",うぇ:"we",うぉ:"wo",しぇ:"she",ちぇ:"che",じぇ:"je",つぁ:"tsa",つぃ:"tsi",つぇ:"tse",つぉ:"tso"};
function hira(v){return String(v??"").normalize("NFKC").replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));}
function roman(v){
 const s=hira(v);let out="",double=false;
 for(let i=0;i<s.length;i++){const c=s[i];if(c==="っ"){double=true;continue;}if(c==="ー"){const vowel=out.match(/[aeiou]$/);if(vowel)out+=vowel[0];continue;}
 const pair=combos[s.slice(i,i+2)],token=pair||kana.get(c)||c;if(pair)i++;
 if(double){if(/^[bcdfghjklmnpqrstvwxyz]/.test(token))out+=token.startsWith("ch")?"t":token[0];double=false;}
 out+=token;
 }return out;
}
function norm(v){return hira(v).toLowerCase().replace(/[āīūēōâîûêô]/g,c=>({ā:"a",ī:"i",ū:"u",ē:"e",ō:"o",â:"a",î:"i",û:"u",ê:"e",ô:"o"}[c])).replace(/ё/g,"е").replace(/[\s・·/,'’.-]+/g,"");}
function simpleRoman(v){return norm(v).replace(/ou|oo/g,"o").replace(/uu/g,"u").replace(/ee/g,"e").replace(/ii/g,"i").replace(/aa/g,"a");}
function index(entries){
 const seen=new Set(),out=[];
 for(const e of Array.isArray(entries)?entries:[]){if(!e||typeof e.id!=="string"||!e.jp||seen.has(e.id))continue;seen.add(e.id);
 const reading=String(e.reading||""),parts=reading.split(/[・·/,;]+/).map(s=>s.trim()).filter(Boolean),spellings=[e.jp,reading,...parts];
 const romans=spellings.map(roman);
 out.push({...e,keys:[...new Set([...spellings,e.ru,e.en,...romans,...romans.map(simpleRoman)].map(norm).filter(Boolean))],exact:[...new Set([...spellings,...romans,...romans.map(simpleRoman)].map(norm).filter(Boolean))]});
 }return out;
}
function search(bank,query="",kind="all",prefs={},favorites=false){
 const q=norm(query),short=simpleRoman(query);
 return bank.filter(w=>(kind==="all"||w.kind===kind)&&(!favorites||prefs[w.id]?.favorite===true))
 .map(w=>({w,rank:!q?0:w.exact.includes(q)||w.exact.includes(short)?0:w.keys.some(k=>k.startsWith(q)||k.startsWith(short))?1:w.keys.some(k=>k.includes(q)||k.includes(short))?2:3}))
 .filter(x=>x.rank<3).sort((a,b)=>a.rank-b.rank).map(x=>x.w);
}
function validId(id){return typeof id==="string"&&id.length>0&&id.length<=100&&!["__proto__","prototype","constructor"].includes(id)&&!/[\u0000-\u001f]/.test(id);}
function stamp(v){return Number.isFinite(Number(v))?Math.max(0,Number(v)):0;}
function clean(value){
 const out=Object.create(null);
 for(const [id,e] of Object.entries(value||{}).filter(([id])=>validId(id)).sort(([a],[b])=>a.localeCompare(b)).slice(0,2500)){
 if(!e||typeof e!=="object")continue;out[id]={favorite:e.favorite===true,pinned:e.pinned===true,note:typeof e.note==="string"?e.note.slice(0,300):"",updatedAt:stamp(e.updatedAt)};
 }return out;
}
function merge(a,b){const l=clean(a),r=clean(b),out=Object.create(null);for(const id of new Set([...Object.keys(l),...Object.keys(r)])){const x=l[id],y=r[id];out[id]=!y||x&&x.updatedAt>=y.updatedAt?x:y;}return clean(out);}
function update(progress,id,patch,now=Date.now()){
 if(!progress||!validId(id)||!patch||typeof patch!=="object")return false;
 const prefs=clean(progress.dictionaryPrefs),prior=prefs[id]||{favorite:false,pinned:false,note:"",updatedAt:0};
 const next={favorite:typeof patch.favorite==="boolean"?patch.favorite:prior.favorite,pinned:typeof patch.pinned==="boolean"?patch.pinned:prior.pinned,note:typeof patch.note==="string"?patch.note.slice(0,300):prior.note,updatedAt:Math.max(stamp(now),prior.updatedAt+1)};
 if(next.favorite===prior.favorite&&next.pinned===prior.pinned&&next.note===prior.note)return false;
 prefs[id]=next;progress.dictionaryPrefs=clean(prefs);return true;
}
window.n5QuestDictionary=Object.freeze({hira,roman,norm,index,search,clean,merge,update});
})();
