"""Build-time import of exact, openly licensed Japanese recordings. No remote playback."""
import csv, hashlib, io, json, re, unicodedata, zipfile, subprocess
from pathlib import Path
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from urllib.parse import urlparse, quote

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "www/assets/recorded"
INDEX = ROOT / "www/js/n5-recorded-index.js"
BASE = "https://downloads.tatoeba.org/exports/"
HOSTS = {"downloads.tatoeba.org", "tatoeba.org", "audio.tatoeba.org", "www.tatoeba.org", "raw.githubusercontent.com", "www.tufs.ac.jp", "media.kanjialive.com", "www.coelang.tufs.ac.jp", "coelang.tufs.ac.jp", "api.github.com"}
LICENSES = {}
for version in ("2.0", "2.5", "3.0", "4.0"):
    for kind in ("by", "by-sa"):
        label = "CC " + kind.upper() + " " + version
        url = "https://creativecommons.org/licenses/" + kind + "/" + version + "/"
        LICENSES[label.lower()] = url
        LICENSES[label.lower().replace(" ", "-")] = url
        LICENSES[url.rstrip("/")] = url
        LICENSES[url.replace("https:", "http:").rstrip("/")] = url
LICENSES.update({"cc by 2.0 fr": "https://creativecommons.org/licenses/by/2.0/fr/",
                 "cc-by-2.0-fr": "https://creativecommons.org/licenses/by/2.0/fr/",
                 "https://creativecommons.org/licenses/by/2.0/fr": "https://creativecommons.org/licenses/by/2.0/fr/",
                 "http://creativecommons.org/licenses/by/2.0/fr": "https://creativecommons.org/licenses/by/2.0/fr/",
                 "cc0": "https://creativecommons.org/publicdomain/zero/1.0/",
                 "cc0 1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
                 "https://creativecommons.org/publicdomain/zero/1.0": "https://creativecommons.org/publicdomain/zero/1.0/"})
def license_url(s):
    key = s.strip().lower().rstrip("/")
    return LICENSES.get(key) or LICENSES.get(re.sub(r"[\s_-]+", "-", key))
def norm(s):
    return unicodedata.normalize("NFC", s).strip()
def digest(b):
    return hashlib.sha256(b).hexdigest()
class Redirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        u = urlparse(newurl)
        if u.scheme != "https" or u.hostname not in HOSTS:
            raise ValueError("Unapproved redirect: " + newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)
def fetch(url, max_bytes):
    u = urlparse(url)
    if u.scheme != "https" or u.hostname not in HOSTS:
        raise ValueError("Unapproved host")
    with build_opener(Redirect()).open(Request(url, headers={"User-Agent":"N5-Quest-Audio-Pack/1.0"}), timeout=60) as r:
        b = r.read(max_bytes + 1)
        if len(b) > max_bytes:
            raise ValueError("Oversized response")
        return b
# Official CC BY 4.0 TUFS Open Language Resources; use only rows documented
# as coming from those resources, not the separately recorded exceptions.
TUFS_REF = "eb4746249830e2c0a8b192a464a74616da3e0453"
TUFS_RAW = "https://raw.githubusercontent.com/matbahasa/TALPCo/"+TUFS_REF+"/"
def compact(s):
    return re.sub(r"\s+", "", norm(s))
def indexed(data):
    return dict(row.split("\t",1) for row in data.decode("utf-8").splitlines() if "\t" in row)
def tufs_import(targets, tasks, index):
    texts = fetch(TUFS_RAW+"jpn/data_jpn.txt", 2*1024*1024)
    links = fetch(TUFS_RAW+"jpn/data_jpn-sound.txt", 2*1024*1024)
    notes = fetch(TUFS_RAW+"readme.md", 2*1024*1024)
    match = re.search(r"Japanese: All sentences except sentences ([\d, ]+)", notes.decode("utf-8"))
    if not match:
        raise RuntimeError("Missing TUFS recording origin statement")
    excluded = set(re.findall(r"\d+", match.group(1)))
    sentences, urls = indexed(texts), indexed(links)
    exact = {}
    for sentence in targets:
        exact.setdefault(compact(sentence), set()).add(sentence)
    chosen = {}
    for row in tasks:
        if len(row)<=10:
            continue
        sid = row[10]
        if sid in excluded or compact(sentences.get(sid,"")) != compact(row[1]):
            raise RuntimeError("TUFS task transcript mismatch: "+sid)
        chosen[sid] = {row[1]}
    for sid, sentence in sentences.items():
        if sid in excluded or sid not in urls:
            continue
        if compact(sentence) in exact:
            chosen.setdefault(sid,set()).update(exact[compact(sentence)])
    records = []
    for sid, aliases in list(chosen.items())[:100]:
        if sid in excluded or not sid.isdigit():
            continue
        old = "http://www.tufs.ac.jp/ts/personal/nomoto/TALPCo/jpn/jpn_"+sid+".mp3"
        if urls.get(sid) not in (old,old.replace("http:","https:")):
            continue
        url = old.replace("http:","https:")
        try:
            audio = fetch(url, 2*1024*1024)
            if len(audio)<200 or not (audio.startswith(b"ID3") or (audio[0]==255 and audio[1]&224==224)):
                raise ValueError("Not MP3")
        except Exception as e:
            print("TUFS audio skipped",sid,str(e),flush=True)
            continue
        sha = digest(audio)
        filename = sha+".mp3"
        (OUT/filename).write_bytes(audio)
        for sentence in aliases:
            index["sentences"][sentence] = filename
        records.append({"source":"TUFS Open Language Resources","sentence":compact(sentences[sid]),"sentenceId":sid,
                        "aliases":sorted(aliases),"audioId":sid,"speaker":"TUFS recording","attributionUrl":"https://malindo.aa-ken.jp/TUFSOpenLgResources.html",
                        "license":"https://creativecommons.org/licenses/by/4.0/","sourceUrl":url,
                        "file":filename,"sha256":sha,"size":len(audio)})
    return records, {"ref":TUFS_REF,"transcriptsSHA256":digest(texts),"linksSHA256":digest(links),"readmeSHA256":digest(notes)}


KA_REF = "e1e24d39fc43e839948a8c7e99743b0994dedad5"
KA_RAW = "https://raw.githubusercontent.com/kanjialive/kanji-data-media/"+KA_REF+"/"
KA_ZIP = "https://media.kanjialive.com/examples_audio/audio-mp3.zip"
def kana(s):
    return "".join(chr(ord(c)-96) if "ァ"<=c<="ヶ" else c for c in unicodedata.normalize("NFKC",s).strip())
def readings(s):
    return {k for x in re.split(r"[・･·、,／/;；\s]+",s)
            if re.fullmatch(r"[ぁ-ゖー]+",(k:=kana(re.sub(r"[()（）.．-]","",x))))}
def get_targets():
    words = {}
    sentences = set()
    for p in sorted((ROOT/"www/js").glob("*.js")):
        if p.name in ("n5-word-audio-index.js","n5-recorded-index.js"):
            continue
        text = p.read_text(encoding="utf-8")
        for m in re.finditer(r'\[\s*"([^"\\]+)"\s*,\s*"([^"\\]+)"\s*,\s*"[^"\\]*[А-Яа-яЁё][^"\\]*"',text):
            word, raw = m.groups()
            rr = readings(raw)
            if rr and len(word)<=40 and re.fullmatch(r"[ぁ-ゖァ-ヶ一-龯々ー]+",word):
                words.setdefault(word,set()).update(rr)
        for m in re.finditer(r'"(?:\\.|[^"\\])*"',text):
            try:
                value=json.loads(m.group())
            except ValueError:
                continue
            for sentence in re.findall(r"[^。！？!?：:\n]+[。！？!?]",value):
                s=sentence.strip()
                if re.fullmatch(r"[ぁ-ゖァ-ヶ一-龯々ー、。！？!?・ 0-9]+",s) and len(s)<=120:
                    sentences.add(s)
    return words,sentences
def kanji_alive(words,existing,index):
    data = fetch(KA_RAW+"language-data/ka_data.csv",8*1024*1024)
    wanted = set((w,r) for w,rs in words.items() for r in rs) - existing
    candidates = {}
    for row in csv.DictReader(io.StringIO(data.decode("utf-8-sig"))):
        prefix = row["kname"]
        if not prefix or "/" in prefix or "\\" in prefix:
            continue
        for i,example in enumerate(json.loads(row["examples"] or "[]")):
            if i>=12 or not example:
                continue
            match = re.fullmatch(r"(.+?)（([^）]+)）",example[0])
            if not match:
                continue
            word,reading=match.groups()
            rr=readings(reading)
            # Multiple possible readings in source are not safe for a single clip.
            if len(rr)!=1:
                continue
            r=next(iter(rr))
            if (word,r) not in wanted:
                continue
            filename=prefix+"_06_"+chr(97+i)+".mp3"
            candidates.setdefault((word,r),[]).append(filename)
    if not candidates:
        return [],{"ref":KA_REF,"csvSHA256":digest(data),"candidatePairs":0}
    archive = fetch(KA_ZIP,200*1024*1024)
    records=[]
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        names={}
        for info in z.infolist():
            name=Path(info.filename).name
            if info.is_dir() or not name.endswith(".mp3") or info.file_size>500000 or info.file_size<100:
                continue
            names.setdefault(name,[]).append(info)
        for (word,r), choices in sorted(candidates.items()):
            found=next((names[n][0] for n in choices if len(names.get(n,[]))==1),None)
            if found is None:
                continue
            audio=z.read(found)
            if not (audio.startswith(b"ID3") or (audio[0]==255 and audio[1]&224==224)):
                continue
            sha=digest(audio)
            filename=sha+".mp3"
            (OUT/filename).write_bytes(audio)
            index["pairs"][word+"|"+r]=filename
            # A bare spelling is enabled only for a known single reading and not for one kanji.
            if len(words[word])==1 and not re.fullmatch(r"[一-龯]",word):
                index["plain"][word]=filename
            records.append({"source":"Kanji alive","word":word,"reading":r,"sourceFile":found.filename,"license":"https://creativecommons.org/licenses/by/4.0/","attributionUrl":"https://kanjialive.com/credits/","file":filename,"sha256":sha,"size":len(audio)})
    return records,{"ref":KA_REF,"csvSHA256":digest(data),"archiveSHA256":digest(archive),"candidatePairs":len(candidates)}

# Additional TUFS basic vocabulary: pinned open wordnet mapping to original
# university recordings. Only the original single lemma with explicit yomi
# (or a kana-only lemma) is eligible; aliases and alternate readings are skipped.
TV_REF="9f024ae108c4f9d9de785522ac3b8e436640f9af"
TV_TSV="https://raw.githubusercontent.com/omwn/tufs/"+TV_REF+"/tufs-vocab.tsv"
def tufs_vocab_candidates(rows, wanted):
    choices={}
    for row in rows:
        if row.get("lang")!="ja":
            continue
        wid,word=row.get("wid",""),norm(row.get("lemma",""))
        if not wid.isascii() or not wid.isdigit() or not re.fullmatch(r"[ぁ-ゖァ-ヶ一-龯々ー]+",word):
            continue
        comment=row.get("comment","")
        if "【よみ】" in comment:
            reading=kana(comment.split("【よみ】",1)[1].split("【意味】",1)[0].strip("; \t"))
        elif re.fullmatch(r"[ぁ-ゖァ-ヶー]+",word):
            reading=kana(word)
        else:
            continue
        if re.fullmatch(r"[ぁ-ゖー]+",reading) and (word,reading) in wanted:
            choices.setdefault((word,reading),set()).add(wid)
    return {pair:sorted(ids,key=int) for pair,ids in choices.items()}
def tufs_vocab(words, existing, index):
    wanted={(w,r) for w,rs in words.items() for r in rs}-existing
    data=fetch(TV_TSV,128*1024*1024)
    csv.field_size_limit(2*1024*1024)
    candidates=tufs_vocab_candidates(csv.DictReader(io.StringIO(data.decode("utf-8-sig")),delimiter="\t",quoting=csv.QUOTE_NONE),wanted)
    print("TUFS exact word candidates:",len(candidates),flush=True)
    records=[]
    for (word,reading),ids in sorted(candidates.items()):
        for wid in ids[:2]:
            url="https://www.coelang.tufs.ac.jp/mt/ja/vmod/sound/word/word_"+wid+".mp3"
            try:
                audio=fetch(url,500000)
                if len(audio)<200 or not (audio.startswith(b"ID3") or (audio[0]==255 and audio[1]&224==224)):
                    raise ValueError("Not MP3")
            except Exception as e:
                print("TUFS vocabulary skipped",wid,str(e),flush=True)
                continue
            sha=digest(audio);filename=sha+".mp3"
            (OUT/filename).write_bytes(audio)
            index["pairs"][word+"|"+reading]=filename
            # Do not assume a kanji spelling alone identifies a pronunciation.
            records.append({"source":"TUFS basic vocabulary","word":word,"reading":reading,"sourceId":wid,"sourceUrl":url,"license":"https://creativecommons.org/licenses/by/4.0/","attributionUrl":"https://malindo.aa-ken.jp/TUFSOpenLgResources.html","file":filename,"sha256":sha,"size":len(audio)})
            break
    return records,{"ref":TV_REF,"tsvSHA256":digest(data),"candidatePairs":len(candidates)}


# The original beta lock includes only a subset of the upstream collection.
# Search the complete pinned tree against the production curriculum, and
# validate the original Git blob ID before including any additional audio.
TF_REF="9725e0e7d628ab616e8b14e126d3daa33eba8d36"
TF_REPO="tofugu/japanese-vocabulary-pronunciation-audio"
def tofugu_extra(words,existing,index):
    wanted={(w,r) for w,rs in words.items() for r in rs}-existing
    raw=fetch("https://api.github.com/repos/"+TF_REPO+"/git/trees/"+TF_REF+"?recursive=1",16*1024*1024)
    tree=json.loads(raw)
    if tree.get("truncated") or not isinstance(tree.get("tree"),list):
        raise RuntimeError("Incomplete Tofugu source tree")
    choices={}
    for e in tree["tree"]:
        if e.get("type")!="blob" or not isinstance(e.get("size"),int) or not 100<=e["size"]<=500000:
            continue
        m=re.fullmatch(r"lib/mp3/([^/]+?)【([^】]+)】\.mp3",e.get("path",""))
        if not m or not re.fullmatch(r"[0-9a-f]{40}",e.get("sha","")):
            continue
        word,reading=norm(m[1]),kana(m[2])
        if (word,reading) in wanted:
            choices.setdefault((word,reading),e)
    records=[]
    for (word,reading),e in sorted(choices.items()):
        url="https://raw.githubusercontent.com/"+TF_REPO+"/"+TF_REF+"/"+"/".join(quote(x,safe="") for x in e["path"].split("/"))
        audio=fetch(url,500000)
        if len(audio)!=e["size"] or hashlib.sha1(b"blob "+str(len(audio)).encode()+b"\0"+audio).hexdigest()!=e["sha"]:
            raise RuntimeError("Tofugu blob verification failed "+e["path"])
        sha=digest(audio);filename=sha+".mp3"
        (OUT/filename).write_bytes(audio)
        index["pairs"][word+"|"+reading]=filename
        records.append({"source":"Tofugu and WaniKani","word":word,"reading":reading,"sourceFile":e["path"],"gitBlobSHA1":e["sha"],"license":"https://creativecommons.org/licenses/by-sa/4.0/","attributionUrl":"https://github.com/"+TF_REPO+"/tree/"+TF_REF,"file":filename,"sha256":sha,"size":len(audio)})
    return records,{"ref":TF_REF,"treeSHA256":digest(raw),"candidatePairs":len(choices)}

def production_coverage(banks,existing,index):
    exact=set(existing)|{tuple(k.split("|",1)) for k in index["pairs"]}
    report={}
    for category in ("vocab","kanji"):
        pairs={(w["word"],r) for w in banks[category] for r in w["readings"]}
        missing=sorted(pairs-exact)
        unknown=[w for w in banks[category] if not w["readings"]]
        report[category]={"entries":len(banks[category]),"readingPairs":len(pairs),"coveredReadingPairs":len(pairs&exact),"missingReadingPairs":missing,"entriesWithoutKanaReading":unknown}
    scripts=set(banks["listening"])
    report["listening"]={"uniqueScripts":len(scripts),"exactFullScriptRecordings":sum(s in index["sentences"] for s in scripts),"missingFullScripts":sorted(scripts-set(index["sentences"]))}
    return report

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    index={"plain":{},"pairs":{},"sentences":{}}
    words,targets=get_targets()
    legacy_pairs={(w,r) for w,rs in words.items() for r in rs}
    banks=json.loads(subprocess.check_output(['node',str(ROOT/'scripts/collect-audio-targets.cjs')],cwd=ROOT))
    for entry in banks['vocab']+banks['kanji']:
        if entry['readings']:
            words.setdefault(entry['word'],set()).update(entry['readings'])
    targets.update(banks['listening'])
    seed=(ROOT/"www/js/n5-native-listening.js").read_text(encoding="utf-8")
    tasks=json.loads(seed.split("const rows=",1)[1].split(";\n",1)[0])
    targets.update(r[1] for r in tasks)
    lock=json.loads((ROOT/"data/word-audio-lock.json").read_text(encoding="utf-8"))
    existing={(r["word"],kana(r["reading"])) for r in lock["records"]}
    sentence_records,tufs=tufs_import(targets,tasks,index)
    word_records,ka=kanji_alive(words,existing,index)
    first_covered=existing|{(r['word'],r['reading']) for r in word_records}
    tofugu,tf=tofugu_extra(words,first_covered,index)
    word_records.extend(tofugu)
    first_covered.update((r['word'],r['reading']) for r in tofugu)
    additional,tv=tufs_vocab(words,first_covered,index)
    word_records.extend(additional)
    actual=set((w,r) for w,rs in words.items() for r in rs)
    combined=existing|{(r["word"],r["reading"]) for r in word_records}
    coverage={"existingWordRecords":len(lock["records"]),"additionalWordPairs":len(word_records),
              "curriculumReadingPairs":len(actual),"coveredCurriculumReadingPairs":len(actual&combined),
              "tofuguAdditionalPairs":len(tofugu),"tufsVocabularyPairs":len(additional),"legacyCurriculumPairs":len(legacy_pairs),"coveredLegacyPairs":len(legacy_pairs&combined),"recordedSentences":len(sentence_records),"newListeningTasks":sum(r[1] in index["sentences"] for r in tasks)}
    manifest={"coverage":coverage,"wordSource":ka,"tufsVocabulary":tv,"tofuguAdditional":tf,"productionCoverage":production_coverage(banks,existing,index),"sentenceSource":tufs,"records":word_records+sentence_records,
              "unmatchedCurriculumReadingPairs":sorted(actual-combined)}
    INDEX.write_text("window.n5QuestRecordedIndex="+json.dumps(index,ensure_ascii=False).replace("<","\\u003c")+";\n",encoding="utf-8")
    (OUT/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (OUT/"NOTICE.txt").write_text("Word recordings: Kanji alive and TUFS Basic Vocabulary (Bond, Nomoto, Morgado da Costa and Bond, 2020), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ , https://kanjialive.com/credits/ . TUFS Open Language Resources, Tokyo University of Foreign Studies, CC BY 4.0, https://malindo.aa-ken.jp/TUFSOpenLgResources.html . TALPCo: Nomoto, Okano, Moeljadi and Sawada (2018). Additional recordings from Tofugu and WaniKani are CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ . Unmodified audio, local filenames changed. Per-file attribution and hashes in manifest.json.\n",encoding="utf-8")
    # Export the remaining human recording requests; do not count synthesized audio.
    report=manifest["productionCoverage"]
    requests=[]
    for category in ("vocab","kanji"):
        for word,reading in report[category]["missingReadingPairs"]:
            requests.append({"kind":category,"text":word,"reading":reading,"id":digest((category+"|"+word+"|"+reading).encode())})
        for entry in report[category]["entriesWithoutKanaReading"]:
            requests.append({"kind":category+"-reading-review","text":entry["word"],"reading":"","id":digest((category+"|"+entry["word"]+"|review").encode())})
    for script in report["listening"]["missingFullScripts"]:
        requests.append({"kind":"listening","text":script,"reading":"","id":digest(("listening|"+script).encode())})
    (OUT/"recording-requests.json").write_text(json.dumps(requests,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Remaining recording requests:",len(requests),flush=True)
    print("Expanded offline audio coverage:",json.dumps(coverage),flush=True)
    if coverage["newListeningTasks"]<19:
        raise RuntimeError("Expected at least 19 verified listening exercises")
    print("Production coverage summary:",json.dumps({k:{a:b for a,b in v.items() if not isinstance(b,list)} for k,v in manifest["productionCoverage"].items()}),flush=True)
    if not word_records:
        raise RuntimeError("No additional Kanji alive clips imported")
if __name__=="__main__":
    main()
