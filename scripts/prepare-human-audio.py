"""Import licensed human speech, matching exact written words/readings and sentences.
No user data is sent. Archive members are read, never extracted as paths.
Generated credits contain source metadata and SHA-256 for every shipped recording.
"""
import bz2, csv, hashlib, io, json, os, re, subprocess, tempfile, time, unicodedata, urllib.request, zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"www/assets/human-audio"
DATA=ROOT/"www/js/n5-human-audio-data.js"
BASE="https://downloads.tatoeba.org/exports/per_language/jpn/"
CSV_URL="https://raw.githubusercontent.com/kanjialive/kanji-data-media/e1e24d39fc43e839948a8c7e99743b0994dedad5/language-data/ka_data.csv"
ZIP_URL="https://media.kanjialive.com/examples_audio/audio-mp3.zip"
CSV_SHA="366193777019bcf0cce2a655efb8c9ca9f651f48"
UA="N5Quest educational audio importer (github.com/raimbekovnurislam2008-creator/JLPT)"
def norm(s): return unicodedata.normalize("NFKC",str(s)).strip()
def reading(s):
    return "".join(chr(ord(c)-96) if "ァ"<=c<="ヶ" else c for c in norm(s))
def fetch(url,maxbytes):
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":UA})
            with urllib.request.urlopen(req,timeout=90) as f:
                data=f.read(maxbytes+1)
            if len(data)>maxbytes: raise ValueError("Source exceeds size limit")
            return data
        except Exception:
            if attempt==2: raise
            time.sleep(2*(attempt+1))
def table(name):
    raw=fetch(BASE+name,30_000_000)
    with bz2.BZ2File(io.BytesIO(raw)) as f:
        for line in io.TextIOWrapper(f,encoding="utf-8"): yield line.rstrip("\r\n").split("\t")
def permitted(license):
    x=re.sub(r"[\s_-]+"," ",license.strip().upper())
    return bool(re.fullmatch(r"(?:CC0|CC 0|CC BY(?: SA)?)(?: (?:1\.0|2\.0|2\.5|3\.0|4\.0)(?: (?:FR|INTERNATIONAL|UNPORTED))?)?",x))
def mp3_ok(b): return len(b)>100 and (b[:3]==b"ID3" or (b[0]==255 and b[1]&224==224))
def store(b,credit,credits):
    if not mp3_ok(b): raise ValueError("Invalid MP3: "+str(credit.get("source")))
    sha=hashlib.sha256(b).hexdigest()
    path=OUT/(sha+".mp3")
    if not path.exists() or hashlib.sha256(path.read_bytes()).hexdigest()!=sha: path.write_bytes(b)
    item=dict(credit,sha256=sha,size=len(b))
    if item not in credits: credits.append(item)
    return sha
def import_kanji(plan,words,examples,credits):
    raw=fetch(CSV_URL,2_000_000)
    if hashlib.sha1(("blob %d\0"%len(raw)).encode()+raw).hexdigest()!=CSV_SHA:
        raise ValueError("Pinned Kanji alive CSV hash mismatch")
    targets={(norm(w),reading(r)) for w,r in plan["pairs"]}
    known={(norm(w),reading(r)) for w,r in plan["allWords"]}
    chars=set(plan["kanji"])
    # The source documents suffix a..l as the corresponding example's order.
    picks=[]
    for row in csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))):
        ch=row["kanji"]
        try: entries=json.loads(row["examples"])
        except (ValueError,TypeError): continue
        selected=0
        for i,ex in enumerate(entries[:12]):
            if not isinstance(ex,list) or not ex: continue
            m=re.fullmatch(r"(.+?)[（(]([^）)]+)[）)]",ex[0].strip())
            if not m: continue
            word,rd=norm(m[1]),reading(m[2])
            if not re.fullmatch(r"[ぁ-ゖー]+",rd): continue
            pair=(word,rd)
            contextual=ch in chars and pair in known and len(word)>1 and selected<3
            if pair not in targets and not contextual: continue
            if contextual: selected+=1
            picks.append((row["kname"]+"_06_"+chr(97+i)+".mp3",word,rd,ch if contextual else "",ex[1] if len(ex)>1 else ""))
    if not picks: raise ValueError("No exact Kanji alive matches")
    archive=fetch(ZIP_URL,650_000_000)
    archive_sha=hashlib.sha256(archive).hexdigest()
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        names={}
        for member in z.infolist():
            if not member.is_dir():
                base=Path(member.filename).name
                if base in names: names[base]=None
                else: names[base]=member
        mapped=set()
        for name,word,rd,ch,meaning in picks:
            member=names.get(name)
            if not member or member.file_size>500_000: continue
            b=z.read(member)
            if not mp3_ok(b): continue
            sha=store(b,{"source":"Kanji alive","license":"CC BY 4.0","author":"Kanji alive","url":ZIP_URL,"archiveSha256":archive_sha,"entry":name,"word":word,"reading":rd},credits)
            if (word,rd) not in mapped:
                words.append([word,rd,sha]);mapped.add((word,rd))
            if ch:
                e=[word,rd,meaning]
                if e not in examples.setdefault(ch,[]): examples[ch].append(e)
    print("KANJI_ALIVE_WORDS",len(words),"EXAMPLE_KANJI",len(examples),flush=True)
    if len(words)<10: raise ValueError("Kanji alive import did not yield enough exact audio matches")
def comprehension(script):
    # Questions are authored for these exact, semantically constrained patterns.
    rules=[
        (r"^(水|お茶|コーヒー|牛乳)を飲みます。$","何を飲みますか。",["水","お茶","コーヒー","牛乳"]),
        (r"^(パン|ご飯|りんご|魚)を食べます。$","何を食べますか。",["パン","ご飯","りんご","魚"]),
        (r"^(?:毎朝|私は)?(六時|七時|八時)に起きます。$","何時に起きますか。",["六時","七時","八時","九時"]),
        (r"^(?:私は)?(東京|大阪|日本)に住んでいます。$","どこに住んでいますか。",["東京","大阪","日本","京都"]),
        (r"^(電車|バス|自転車|車)で行きます。$","何で行きますか。",["電車","バス","自転車","車"]),
        (r"^(?:私は)?(犬|猫|魚|肉)が好きです。$","何が好きですか。",["犬","猫","魚","肉"]),
        (r"^今日は(雨|雪|晴れ|曇り)です。$","今日の天気はどうですか。",["雨","雪","晴れ","曇り"]),
        (r"^(駅|トイレ|銀行|郵便局)はどこですか。$","どこを探していますか。",["駅","トイレ","銀行","郵便局"])
    ]
    for pattern,question,options in rules:
        m=re.fullmatch(pattern,script)
        if m:
            ans=m.group(1)
            return question,[ans]+[v for v in options if v!=ans]
    return None
def import_sentences(plan,sentences,exercises,credits):
    groups=json.loads((ROOT/"data/native-listening-candidates.json").read_text("utf-8"))
    choices={}
    for topic,rows in groups:
        for i,s in enumerate(rows):
            # Original distractors from same category, not claimed as recorded text.
            others=[x for x in rows if x!=s and x.rstrip("。")!=s.rstrip("。")]
            choices[norm(s)]=(topic,[s]+others[:3])
    targets={norm(s) for s in plan["sentences"] if s}
    targets.update(choices)
    native=set()
    for row in table("jpn_user_languages.tsv.bz2"):
        if len(row)>=3 and row[0]=="jpn" and row[1]=="5": native.add(row[2])
    if not native: raise ValueError("No self-reported native speakers in export")
    source={}
    for row in table("jpn_sentences_detailed.tsv.bz2"):
        if len(row)>=4 and row[1]=="jpn" and norm(row[2]) in targets:
            source[row[0]]=(norm(row[2]),row[3])
    options={}
    for row in table("jpn_sentences_with_audio.tsv.bz2"):
        if len(row)<5: continue
        sid,aid,user,lic,attribution=row[:5]
        if sid in source and aid.isdigit() and sid.isdigit() and user in native and permitted(lic):
            options.setdefault(source[sid][0],[]).append((sid,aid,user,lic,attribution))
    speakers=set()
    # Preserve original audio bytes, license, author and ID. Try a second
    # eligible recording if the first download is missing.
    for script,items in sorted(options.items()):
        for sid,aid,user,lic,attribution in sorted(items,key=lambda x:(x[2] in speakers,int(x[1]))):
            try:
                b=fetch("https://tatoeba.org/audio/download/"+aid,1_000_000)
                if not mp3_ok(b): continue
                sha=store(b,{"source":"Tatoeba","sentenceId":sid,"audioId":aid,"author":user,"license":lic,"attributionUrl":attribution,"sentenceAuthor":source[sid][1],"sentenceLicense":"CC BY 2.0 FR","text":script,"nativeLevel":"self-reported 5"},credits)
            except Exception as e:
                print("Skipped audio",aid,str(e),flush=True);continue
            sentences.append([script,sha]);speakers.add(user)
            if script in choices:
                topic,opts=choices[script]
                if len(set(opts))==4:
                    question,answers=comprehension(script) or ("聞いた文を選んでください。",opts)
                    exercises.append({"id":"tatoeba-"+sid,"topic":topic,"audio":script,"question":question,"options":answers,"sha":sha})
            break
    print("TATOEBA_SENTENCES",len(sentences),"NATIVE_EXERCISES",len(exercises),"SPEAKERS",len(speakers),flush=True)
    if len(exercises)<12 or len(speakers)<2:
        raise ValueError("Not enough verified native exercises or speakers; refuse an incomplete listening release")
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    plan=json.loads(subprocess.check_output(["node","scripts/human-audio-plan.cjs"],cwd=ROOT))
    words,sentences,exercises,examples,credits=[],[],[],{},[]
    import_kanji(plan,words,examples,credits)
    import_sentences(plan,sentences,exercises,credits)
    payload={"words":words,"sentences":sentences,"exercises":exercises,"examples":examples,"credits":credits}
    DATA.write_text("window.n5QuestHumanAudioData="+json.dumps(payload,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
    (OUT/"credits.json").write_text(json.dumps(credits,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("HUMAN_AUDIO "+json.dumps({"words":len(words),"sentences":len(sentences),"exercises":len(exercises),"files":len(set(x["sha256"] for x in credits))}),flush=True)
if __name__=="__main__": main()
