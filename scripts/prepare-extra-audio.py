"""Build-time import of exact, openly licensed Japanese recordings. No remote playback."""
import bz2, csv, hashlib, io, json, re, unicodedata, zipfile, subprocess, os
from pathlib import Path
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from urllib.error import HTTPError
from urllib.parse import urlparse, quote, urlencode

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "www/assets/recorded"
INDEX = ROOT / "www/js/n5-recorded-index.js"
BASE = "https://downloads.tatoeba.org/exports/"
HOSTS = {"downloads.tatoeba.org", "tatoeba.org", "audio.tatoeba.org", "www.tatoeba.org", "raw.githubusercontent.com", "www.tufs.ac.jp", "media.kanjialive.com", "www.coelang.tufs.ac.jp", "coelang.tufs.ac.jp", "api.github.com", "commons.wikimedia.org", "upload.wikimedia.org", "www.kitsunebi.study"}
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
        redirected = super().redirect_request(req, fp, code, msg, headers, newurl)
        if redirected is not None:
            redirected.remove_header("Authorization")
        return redirected
def fetch(url, max_bytes):
    u = urlparse(url)
    if u.scheme != "https" or u.hostname not in HOSTS:
        raise ValueError("Unapproved host")
    request = Request(url, headers={"User-Agent":"N5-Quest-Audio-Pack/1.0"})
    # CI token is used only for the fixed GitHub API origin, never for media hosts or redirected requests.
    token = os.environ.get("N5_GITHUB_API_TOKEN")
    if token and u.netloc == "api.github.com":
        request.add_unredirected_header("Authorization", "Bearer " + token)
    with build_opener(Redirect()).open(request, timeout=60) as r:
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
# Reviewed spelling variants of the same lexical item, not homophones.
TUFS_SPELLING_VARIANTS=[["あさって","あさって","明後日"],["いい","いい","良い"],["かばん","かばん","鞄"],["ちゃわん","ちゃわん","茶碗"],["にぎやか","にぎやか","賑やか"]]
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
            reading=kana(re.split(r"【意味\s*】",comment.split("【よみ】",1)[1],maxsplit=1)[0].strip("; \t"))
        elif re.fullmatch(r"[ぁ-ゖァ-ヶー]+",word):
            reading=kana(word)
        else:
            continue
        if not re.fullmatch(r"[ぁ-ゖー]+",reading):
            continue
        spellings=[word]+[alias for original,yomi,alias in TUFS_SPELLING_VARIANTS if (original,yomi)==(word,reading)]
        for spelling in spellings:
            if (spelling,reading) in wanted:
                choices.setdefault((spelling,reading),set()).add((wid,word))
    return {pair:sorted(ids,key=lambda x:int(x[0])) for pair,ids in choices.items()}
def tufs_vocab(words, existing, index):
    wanted={(w,r) for w,rs in words.items() for r in rs}-existing
    data=fetch(TV_TSV,128*1024*1024)
    csv.field_size_limit(2*1024*1024)
    candidates=tufs_vocab_candidates(csv.DictReader(io.StringIO(data.decode("utf-8-sig")),delimiter="\t",quoting=csv.QUOTE_NONE),wanted)
    print("TUFS exact word candidates:",len(candidates),flush=True)
    records=[]
    for (word,reading),ids in sorted(candidates.items()):
        for wid,source_word in ids[:2]:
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
            records.append({"source":"TUFS basic vocabulary","word":word,"reading":reading,"sourceId":wid,"sourceSpelling":source_word,"sourceUrl":url,"license":"https://creativecommons.org/licenses/by/4.0/","attributionUrl":"https://malindo.aa-ken.jp/TUFSOpenLgResources.html","file":filename,"sha256":sha,"size":len(audio)})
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


# Higa4 declares Japanese as their native language (Wikidata User ja-N).
# Only unambiguous kana transcriptions from this speaker are eligible here.
# No spelling inference from a kanji filename, and no inference from homophones.
LL_API="https://commons.wikimedia.org/w/api.php"
LL_AUTHORS=("Fukujinzuke","Higa4")
# File-description revisions inspected for exact Japanese transcripts and CC BY 4.0.
# Public provenance catalog: use the ORIGINAL Commons recording, never the
# adapted third-party MP3. Only matching kana transcripts from the two reviewed
# speakers are eligible; original SHA-1 and licence must be present.
LL_CATALOG="https://www.kitsunebi.study/audio/manifest.json"

# Recovery lock from the successful run 47893886176. Only exact verified WAV
# originals are extracted, not any executable or other file from the APK.
LL_SEED=[["おはようございます","aa369bbd30a6dfcd300a81ce4007a8de391f4f638042c64aaf92eee2c480102e","a8c181c30378b26d63fe592a96466dac5041f588",161580,"a/a0"],["すみません","33ff0adae4db69969a9bd5d061deadd757e1b0bdb6221c0def4516bb8e151b84","19a2cbed13b616bbc180d16ee8a1ac4794418bd7",115500,"5/5e"],["あう","6ad99d949d047c0e78752eb44e69b38d63f9e2399b548df5bd2b9aa84009c43f","0fafa9ddc68df53b44d6c4feb479b9a522cd4938",81708,"2/2a"],["あがる","3bb0e61a3ea9339e209fb9a7d60099e7d77d50832b4c7f9621fb24c7873d98c3","94ef094cd5a8dd3dedab97d775d3296181a4d92c",103980,"7/71"],["あく","4bca765c35066fba08e1a266a02e8f47b7be444e6bca79233b80a252b1563823","4b1247d642c178c4f55af1fb97ed9f940f10fca5",91180,"e/e6"],["あざ","f85a7e4282a2d75cb0bdf14f39ed821db672f8ffa6b14b6d3692e396a322ac3d","9191a26e23b4f98097b670426c3706dbf51636cd",88620,"a/ae"],["あたらしい","a77934e583e162f7cfe9d09473d515606394f96cc4af9ac7581e5fb029e52dea","217fbfe0ff7970deb8e72745565d0df26806d607",127276,"e/e4"]]
LL_SEED_DIR=ROOT/".n5-commons-cache"
def recover_commons():
    LL_SEED_DIR.mkdir(exist_ok=True)
    seed=ROOT/".n5-commons-seed"/"app-debug.apk"
    if seed.is_file():
        with zipfile.ZipFile(seed) as apk:
            for form,sha,sha1,size,folder in LL_SEED:
                dest=LL_SEED_DIR/(sha+".wav")
                if dest.exists():
                    continue
                name="assets/public/assets/recorded/"+sha+".wav"
                try:
                    entry=apk.getinfo(name)
                except KeyError:
                    continue
                if entry.file_size!=size:
                    raise RuntimeError("Incorrect seeded audio size")
                audio=apk.read(entry)
                if digest(audio)!=sha or hashlib.sha1(audio).hexdigest()!=sha1:
                    raise RuntimeError("Incorrect seeded audio checksum")
                dest.write_bytes(audio)
    samples={}
    for form,sha,sha1,size,folder in LL_SEED:
        dest=LL_SEED_DIR/(sha+".wav")
        if not dest.exists():
            continue
        audio=dest.read_bytes()
        if len(audio)!=size or digest(audio)!=sha or hashlib.sha1(audio).hexdigest()!=sha1 or audio[:4]!=b"RIFF" or audio[8:12]!=b"WAVE":
            raise RuntimeError("Invalid cached Commons audio")
        (OUT/dest.name).write_bytes(audio)
        title="LL-Q5287 (jpn)-Fukujinzuke-"+form+".wav"
        samples[form]={"source":"Lingua Libre","speaker":"Fukujinzuke","word":form,"reading":kana(form),
            "sourceFile":"File:"+title,"sourceUrl":"https://upload.wikimedia.org/wikipedia/commons/"+folder+"/"+quote(title.replace(" ","_"),safe=""),
            "sourceSHA1":sha1,"license":"https://creativecommons.org/licenses/by/4.0/",
            "attributionUrl":"https://commons.wikimedia.org/wiki/File:"+quote(title.replace(" ","_"),safe=""),
            "file":dest.name,"sha256":sha,"size":size}
    print("Previously verified Commons originals recovered:",len(samples),flush=True)
    return samples

def lingua_libre(words,existing,banks,index):
    targets={(w,r) for w,rs in words.items() for r in rs
             if re.fullmatch(r"[ぁ-ゖァ-ヶー]+",w) and kana(w)==r} - existing
    # Standalone kana readings may also serve a separate phonetic practice button.
    needed={r for k in banks["kanji"] for r in k["readings"] if (k["word"],r) not in existing}
    forms=sorted({w for w,r in targets}|needed)
    samples=recover_commons()
    forms=[w for w in forms if w not in samples]
    # Respect Wikimedia's prior 429. Default builds reuse verified originals
    # only. A later reviewed import may explicitly opt in to network access.
    network=__import__("os").environ.get("N5_COMMONS_NETWORK")=="1"
    metadata={}
    diagnostics={"pages":0,"withAudio":0,"licensed":0,"attributed":0}
    blocked=False
    for author in LL_AUTHORS if network else ():
        if blocked:break
        for start in range(0,len(forms),20):
            group=forms[start:start+20]
            titles=["File:LL-Q5287 (jpn)-"+author+"-"+w+".wav" for w in group]
            params={"action":"query","format":"json","formatversion":"2","prop":"imageinfo",
                    "iiprop":"url|size|sha1|mime|extmetadata","titles":"|".join(titles)}
            try:
                response=json.loads(fetch(LL_API+"?"+urlencode(params),4*1024*1024))
                if "error" in response:
                    print("Lingua Libre API error:",response["error"].get("code"),flush=True)
                    break
            except HTTPError as e:
                if e.code==429:blocked=True
                print("Lingua Libre metadata unavailable:",str(e),flush=True);break
            except Exception as e:
                print("Lingua Libre metadata unavailable:",str(e),flush=True);break
            for page in response.get("query",{}).get("pages",[]):
                diagnostics["pages"]+=1
                m=re.fullmatch(r"File:LL-Q5287 \(jpn\)-"+re.escape(author)+r"-([ぁ-ゖァ-ヶー]+)\.wav",page.get("title",""))
                if not m or not page.get("imageinfo"):
                    continue
                diagnostics["withAudio"]+=1
                info=page["imageinfo"][0];extra=info.get("extmetadata",{})
                license=license_url(extra.get("LicenseUrl",{}).get("value","")) or license_url(extra.get("LicenseShortName",{}).get("value",""))
                if not license:
                    continue
                diagnostics["licensed"]+=1
                if author.lower() not in extra.get("Artist",{}).get("value","").lower():
                    continue
                diagnostics["attributed"]+=1
                if info.get("mime") not in ("audio/wav","audio/x-wav","audio/wave","application/ogg") or not isinstance(info.get("size"),int) or not 100<=info["size"]<=2*1024*1024:
                    continue
                metadata.setdefault(m[1],(page,info,license,author))
    print("Lingua Libre metadata diagnostics:",json.dumps(diagnostics),flush=True)
    records=[]
    for form,record in samples.items():
        if (form,kana(form)) in targets:
            index["pairs"][form+"|"+kana(form)]=record["file"];index["plain"][form]=record["file"]
            records.append(record)
        else:
            records.append(dict(record,readingSampleOnly=True))
    for form,(page,info,license,author) in sorted(metadata.items()):
        if blocked:break
        try:
            audio=fetch(info["url"],2*1024*1024)
            original_sha=info.get("sha1","")
            if len(audio)!=info["size"] or audio[:4]!=b"RIFF" or audio[8:12]!=b"WAVE":
                raise ValueError("Invalid WAV size or header")
            actual=hashlib.sha1(audio).hexdigest()
            if actual!=original_sha and int(actual,16)!=int(original_sha,36):
                raise ValueError("Original SHA-1 mismatch")
        except HTTPError as e:
            print("Lingua Libre clip skipped:",form,str(e),flush=True)
            if e.code==429:blocked=True;break
            continue
        except Exception as e:
            print("Lingua Libre clip skipped:",form,str(e),flush=True);continue
        sha=digest(audio);filename=sha+".wav"
        (OUT/filename).write_bytes(audio)
        record={"source":"Lingua Libre","speaker":author,"word":form,"reading":kana(form),
                "sourceFile":page["title"],"sourceUrl":info["url"],"sourceSHA1":actual,
                "license":license,"attributionUrl":"https://commons.wikimedia.org/wiki/"+quote(page["title"].replace(" ","_"),safe=":"),
                "file":filename,"sha256":sha,"size":len(audio)}
        samples[form]=record
        if (form,kana(form)) in targets:
            index["pairs"][form+"|"+kana(form)]=filename
            index["plain"][form]=filename
            records.append(record)
        else:
            records.append(dict(record,readingSampleOnly=True))
    # A second route via the public source catalogue, avoiding guesses about
    # Commons filenames or manually transcribed hashes.
    try:
        catalogue=json.loads(fetch(LL_CATALOG,8*1024*1024)) if network and not blocked else {"files":[]}
    except Exception as e:
        print("Commons provenance catalogue unavailable:",str(e),flush=True)
        catalogue={"files":[]}
    catalog_count=0
    for item in catalogue.get("files",[]):
        if item.get("source")!="lingualibre" or item.get("speaker") not in LL_AUTHORS:
            continue
        form=norm(item.get("text",""))
        if form not in forms or form in samples or kana(form)!=kana(item.get("reading","")) or not re.fullmatch(r"[ぁ-ゖァ-ヶー]+",form):
            continue
        author=item["speaker"]
        title=item.get("sourceFile","")
        if title!="LL-Q5287 (jpn)-"+author+"-"+form+".wav":
            continue
        license=license_url(item.get("licence",""))
        revision=re.search(r"SHA-1 ([a-f0-9]{40}), page revision ([0-9]+)",item.get("revision",""))
        if not license or not revision:
            continue
        name=title.replace(" ","_");h=hashlib.md5(name.encode()).hexdigest()
        url="https://upload.wikimedia.org/wikipedia/commons/"+h[0]+"/"+h[:2]+"/"+quote(name,safe="")
        try:
            audio=fetch(url,2*1024*1024)
            if len(audio)<100 or audio[:4]!=b"RIFF" or audio[8:12]!=b"WAVE" or hashlib.sha1(audio).hexdigest()!=revision[1]:
                raise ValueError("Original WAV checksum mismatch")
        except HTTPError as e:
            print("Catalogue recording skipped:",form,str(e),flush=True)
            if e.code==429:break
            continue
        except Exception as e:
            print("Catalogue recording skipped:",form,str(e),flush=True);continue
        sha=digest(audio);dest=sha+".wav";(OUT/dest).write_bytes(audio)
        record={"source":"Lingua Libre","speaker":author,"word":form,"reading":kana(form),"sourceFile":"File:"+title,
                "sourceUrl":url,"sourceSHA1":revision[1],"license":license,
                "attributionUrl":"https://commons.wikimedia.org/w/index.php?oldid="+revision[2],
                "reviewedPageRevision":int(revision[2]),"reviewedSourceChecksum":revision[1],
                "provenanceCatalog":LL_CATALOG,"file":dest,"sha256":sha,"size":len(audio)}
        samples[form]=record;catalog_count+=1
        if (form,kana(form)) in targets:
            index["pairs"][form+"|"+kana(form)]=dest;index["plain"][form]=dest;records.append(record)
        else:
            records.append(dict(record,readingSampleOnly=True))
    print("Lingua Libre catalogue originals verified:",catalog_count,flush=True)
    # A standalone greeting may also be the entire listening script. Do not strip internal punctuation or speaker roles.
    for script in banks["listening"]:
        if script not in index["sentences"] and re.fullmatch(r"[ぁ-ゖァ-ヶー]+。?",script):
            rec=samples.get(script.rstrip("。"))
            if rec:
                index["sentences"][script]=rec["file"]
    print("Lingua Libre:",len(metadata),"licensed candidates;",sum(not r.get("readingSampleOnly") for r in records),"exact kana pairs",flush=True)
    return records,samples
# For kun-yomi written without okurigana on a kanji card, use the actual
# complete Japanese word, explicitly listed here, not an unrelated homophone.
READING_FORMS={
 ("一","ひとつ"):"一つ",("二","ふたつ"):"二つ",("三","みっつ"):"三つ",("五","いつつ"):"五つ",("六","むっつ"):"六つ",("八","やっつ"):"八つ",
 ("上","あがる"):"上がる",("下","さがる"):"下がる",("休","やすむ"):"休む",("会","あう"):"会う",("入","いれる"):"入れる",("入","はいる"):"入る",
 ("出","だす"):"出す",("出","でる"):"出る",("分","わかる"):"分かる",("分","わける"):"分ける",("円","まるい"):"円い",("古","ふるい"):"古い",
 ("売","うる"):"売る",("外","はずす"):"外す",("多","おおい"):"多い",("大","おおきい"):"大きい",("学","まなぶ"):"学ぶ",("安","やすい"):"安い",
 ("小","ちいさい"):"小さい",("少","すくない"):"少ない",("新","あたらしい"):"新しい",("書","かく"):"書く",("来","くる"):"来る",
 ("止","とまる"):"止まる",("止","とめる"):"止める",("生","いきる"):"生きる",("空","あく"):"空く",("立","たつ"):"立つ",
 ("聞","きく"):"聞く",("行","いく"):"行く",("見","みる"):"見る",("言","いう"):"言う",("話","はなす"):"話す",("読","よむ"):"読む",
 ("買","かう"):"買う",("走","はしる"):"走る",("長","ながい"):"長い",("食","たべる"):"食べる",("飲","のむ"):"飲む",("高","たかい"):"高い",("黒","くろい"):"黒い"
}

# The publisher explicitly permits redistribution of these adaptations under
# the original CC terms. This is a separate provenance class: the upstream
# WAV checksum is NOT the checksum of the processed MP3.
def adapted_lingua_candidates(catalogue,forms):
    accepted={}
    for item in catalogue.get("files",[]):
        if item.get("source")!="lingualibre" or item.get("speaker") not in LL_AUTHORS:
            continue
        form=norm(item.get("text",""))
        if form not in forms or not re.fullmatch(r"[ぁ-ゖァ-ヶー]+",form) or kana(form)!=kana(item.get("reading","")):
            continue
        author=item["speaker"]
        title=item.get("sourceFile","")
        if title!="LL-Q5287 (jpn)-"+author+"-"+form+".wav":
            continue
        rev=re.search(r"SHA-1 ([a-f0-9]{40}), page revision ([0-9]+)",item.get("revision",""))
        lic=license_url(item.get("licence","")) or ("https://creativecommons.org/publicdomain/zero/1.0/" if item.get("licence")=="CC0-1.0" else None)
        filename=item.get("file","")
        if not rev or not lic or not re.fullmatch(r"[a-f0-9]{12}\.mp3",filename):
            continue
        accepted.setdefault(form,(item,rev[1],rev[2],lic))
    return accepted

def adapted_lingua(words,existing,banks,index,samples):
    missing={(w,r) for w,rs in words.items() for r in rs if re.fullmatch(r"[ぁ-ゖァ-ヶー]+",w) and kana(w)==r}-existing
    readings={r for k in banks["kanji"] for r in k["readings"] if (k["word"],r) not in existing}
    forms=({w for w,r in missing}|readings)-set(samples)
    if not forms:
        return [],{"status":"no-targets","recordings":0}
    try:
        raw=fetch(LL_CATALOG,8*1024*1024)
        catalogue=json.loads(raw)
        choices=adapted_lingua_candidates(catalogue,forms)
    except (OSError,ValueError) as e:
        print("Adapted Lingua Libre catalogue unavailable:",str(e),flush=True)
        return [],{"status":"unavailable","recordings":0}
    records=[]
    for form,(item,original_sha,revision,license) in sorted(choices.items())[:80]:
        url="https://www.kitsunebi.study/audio/"+item["file"]
        try:
            audio=fetch(url,500000)
            if len(audio)<200 or not (audio.startswith(b"ID3") or (audio[0]==255 and audio[1]&224==224)):
                raise ValueError("Not MP3")
        except HTTPError as e:
            print("Adapted recording skipped",form,str(e),flush=True)
            if e.code==429:break
            continue
        except (OSError,ValueError) as e:
            print("Adapted recording skipped",form,str(e),flush=True)
            continue
        sha=digest(audio);filename=sha+".mp3"
        (OUT/filename).write_bytes(audio)
        record={"source":"Lingua Libre adaptation","speaker":item["speaker"],"word":form,"reading":kana(form),
                "sourceFile":item["sourceFile"],"sourceUrl":url,"originalSourceSHA1":original_sha,
                "reviewedPageRevision":int(revision),"license":license,
                "attributionUrl":"https://commons.wikimedia.org/w/index.php?oldid="+revision,
                "adaptationBy":"Kitsunebi","adaptation":"Silence trimmed, loudness normalized, converted to mono MP3",
                "adaptationCredits":"https://www.kitsunebi.study/licenses/","catalogueSHA256":digest(raw),
                "file":filename,"sha256":sha,"size":len(audio)}
        samples[form]=record
        if (form,kana(form)) in missing:
            index["pairs"][form+"|"+kana(form)]=filename
            index["plain"][form]=filename
            records.append(record)
        else:
            records.append(dict(record,readingSampleOnly=True))
    print("Adapted Lingua Libre candidates:",len(choices),"recordings:",len(records),flush=True)
    return records,{"status":"ok","catalogueSHA256":digest(raw),"candidates":len(choices),"recordings":len(records)}

def reading_samples(banks,lock,records,lingua,index):
    known={(r["word"],kana(r["reading"])):r for r in lock["records"]}
    exact=set(known)|{tuple(k.split("|",1)) for k in index["pairs"]}
    supplemental={(r["word"],r["reading"]):r for r in records if "word" in r and not r.get("readingSampleOnly")}
    kana_lock=json.loads((ROOT/"data/kana-audio-lock.json").read_text(encoding="utf-8"))
    mora={r["hiragana"]:r for r in kana_lock["records"]}
    samples=[]
    for word,reading in sorted({(k["word"],r) for k in banks["kanji"] for r in k["readings"]}-exact):
        form=READING_FORMS.get((word,reading))
        old=known.get((form,reading));supp=supplemental.get((form,reading))
        if supp:
            filename=supp["file"];kind="word-form"
        elif old:
            audio=(ROOT/"www/assets/word-audio"/(old["sha"]+".mp3")).read_bytes()
            if hashlib.sha1(b"blob "+str(len(audio)).encode()+b"\0"+audio).hexdigest()!=old["sha"]:
                raise RuntimeError("Reading word-form integrity failure")
            sha=digest(audio);filename=sha+".mp3"
            (OUT/filename).write_bytes(audio)
            samples.append({"source":"Tofugu and WaniKani","sourceFile":old["path"],"gitBlobSHA1":old["sha"],
                "word":form,"reading":reading,"readingSampleOnly":True,"license":"https://creativecommons.org/licenses/by-sa/4.0/",
                "attributionUrl":"https://github.com/"+TF_REPO+"/tree/"+TF_REF,"sha256":sha,"size":len(audio),"file":filename})
            kind="word-form"
        elif reading in lingua:
            filename=lingua[reading]["file"];form=reading;kind="kana-recording"
        elif reading in mora:
            old=mora[reading];audio=(ROOT/"www/assets/kana"/old["path"]).read_bytes()
            if hashlib.sha1(b"blob "+str(len(audio)).encode()+b"\0"+audio).hexdigest()!=old["sha"]:
                raise RuntimeError("Reading kana integrity failure")
            sha=digest(audio);filename=sha+".mp3";(OUT/filename).write_bytes(audio)
            form=reading;kind="kana-recording"
            samples.append({"source":"FUN Japanese Learning","sourceFile":old["path"],"word":form,"reading":reading,
                "readingSampleOnly":True,"license":"https://creativecommons.org/licenses/by/4.0/",
                "attributionUrl":"https://funjapaneselearning.com/","sha256":sha,"size":len(audio),"file":filename})
        else:
            continue
        key=word+"|"+reading;index["readingSamples"][key]=filename
        index["readingSampleLabels"][key]=form
    return samples


# Context examples are distinct from isolated readings: never use the full
# compound as the isolated pronunciation or count it as exact coverage.
COMPOUND_EXAMPLES=[["上","じょう","上手","じょうず"],["下","か","地下","ちか"],["中","ちゅう","中学校","ちゅうがっこう"],["今","こん","今週","こんしゅう"],["休","きゅう","休日","きゅうじつ"],["先","せん","先生","せんせい"],["入","にゅう","入学","にゅうがく"],["人","じん","日本人","にほんじん"],["前","ぜん","午前","ごぜん"],["力","りょく","体力","たいりょく"],["北","ほく","東北","とうほく"],["午","ご","午後","ごご"],["南","なん","南口","なんぐち"],["友","ゆう","友人","ゆうじん"],["口","こう","人口","じんこう"],["古","こ","中古","ちゅうこ"],["右","ゆう","左右","さゆう"],["国","こく","外国","がいこく"],["売","ばい","売店","ばいてん"],["外","がい","外国","がいこく"],["大","だい","大学","だいがく"],["女","じょ","女性","じょせい"],["子","し","女子","じょし"],["学","がく","学生","がくせい"],["安","あん","安心","あんしん"],["小","しょう","小学校","しょうがっこう"],["少","しょう","少年","しょうねん"],["山","さん","富士山","ふじさん"],["左","さ","左右","さゆう"],["年","ねん","来年","らいねん"],["店","てん","店員","てんいん"],["後","こう","後半","こうはん"],["後","ご","午後","ごご"],["手","しゅ","選手","せんしゅ"],["文","もん","文句","もんく"],["新","しん","新聞","しんぶん"],["旅","りょ","旅行","りょこう"],["日","にち","日曜日","にちようび"],["昼","ちゅう","昼食","ちゅうしょく"],["時","じ","時間","じかん"],["書","しょ","辞書","じしょ"],["月","げつ","月曜日","げつようび"],["朝","ちょう","朝食","ちょうしょく"],["木","もく","木曜日","もくようび"],["来","らい","来週","らいしゅう"],["東","とう","東京","とうきょう"],["校","こう","学校","がっこう"],["止","し","中止","ちゅうし"],["水","すい","水曜日","すいようび"],["火","か","火曜日","かようび"],["父","ふ","祖父","そふ"],["生","せい","先生","せんせい"],["男","だん","男性","だんせい"],["目","もく","目的","もくてき"],["空","くう","空港","くうこう"],["聞","ぶん","新聞","しんぶん"],["花","か","花瓶","かびん"],["行","こう","銀行","ぎんこう"],["西","さい","関西","かんさい"],["西","せい","西洋","せいよう"],["見","けん","意見","いけん"],["言","げん","言語","げんご"],["話","わ","電話","でんわ"],["語","ご","日本語","にほんご"],["読","どく","読書","どくしょ"],["足","そく","遠足","えんそく"],["車","しゃ","電車","でんしゃ"],["週","しゅう","今週","こんしゅう"],["長","ちょう","社長","しゃちょう"],["間","かん","時間","じかん"],["電","でん","電車","でんしゃ"],["食","しょく","食事","しょくじ"],["飲","いん","飲食","いんしょく"],["高","こう","高校","こうこう"],["魚","ぎょ","金魚","きんぎょ"],["黒","こく","黒板","こくばん"],["七","しち","七時","しちじ"],["九","く","九月","くがつ"],["体","たい","体力","たいりょく"],["分","ぶん","十分","じゅうぶん"],["土","ど","土曜日","どようび"],["多","た","多数","たすう"],["金","かね","お金","おかね"],["青","せい","青年","せいねん"],["耳","じ","耳鼻科","じびか"]]
def compound_examples(banks,lock,records,index):
    known={(r["word"],kana(r["reading"])):r for r in lock["records"]}
    supplemental={(r["word"],r["reading"]):r for r in records if "word" in r and not r.get("readingSampleOnly")}
    allowed={(k["word"],r) for k in banks["kanji"] for r in k["readings"]}
    for char,reading,word,yomi in COMPOUND_EXAMPLES:
        if (char,reading) not in allowed or char not in word or reading not in yomi:
            continue
        if (word,yomi) not in known and (word,yomi) not in supplemental:
            continue
        key=char+"|"+reading
        index["compoundExampleLabels"][key]=word
        index["compoundExampleReadings"][key]=yomi
    print("Verified compound reading examples:",len(index["compoundExampleLabels"]),flush=True)


# Only reviewed forms of the actual character/reading pairs. Keep example
# requests outside the curriculum denominator and never promote them to
# exact isolated-kanji recordings.
READING_FORMS.update({
 ("語","かたる"):"語る",("明","あかるい"):"明るい",("帰","かえる"):"帰る",
 ("近","ちかい"):"近い",("遠","とおい"):"遠い",("乗","のる"):"乗る",
 ("降","おりる"):"降りる",("切","きる"):"切る",("働","はたらく"):"働く",
 ("起","おきる"):"起きる",("寝","ねる"):"寝る",("洗","あらう"):"洗う",
 ("使","つかう"):"使う",("待","まつ"):"待つ",("作","つくる"):"作る",
 ("晴","はれる"):"晴れる",("曇","くもる"):"曇る",("美","うつくしい"):"美しい",
 ("計","はかる"):"計る",("好","すき"):"好き",("短","みじかい"):"短い",
 ("忙","いそがしい"):"忙しい",("静","しずか"):"静か",("難","むずかしい"):"難しい",
 ("易","やさしい"):"易しい",("楽","たのしい"):"楽しい",("遅","おそい"):"遅い",
 ("早","はやい"):"早い",("寒","さむい"):"寒い",("暑","あつい"):"暑い",
 ("熱","あつい"):"熱い",("痛","いたい"):"痛い",("建","たてる"):"建てる",
 ("教","おしえる"):"教える",("問","とう"):"問う",("答","こたえる"):"答える",
 ("写","うつす"):"写す",("歌","うたう"):"歌う",("踊","おどる"):"踊る",
 ("習","ならう"):"習う",("遊","あそぶ"):"遊ぶ",("強","つよい"):"強い",
 ("動","うごく"):"動く",("去","さる"):"去る",("持","もつ"):"持つ",
 ("撮","とる"):"撮る",("歩","あるく"):"歩く",("甘","あまい"):"甘い",
 ("狭","せまい"):"狭い",("曲","まがる"):"曲がる",("飛","とぶ"):"飛ぶ",
 ("行","ゆく"):"行く",("通","とおる"):"通る",("通","かよう"):"通う"
})
COMPOUND_EXAMPLES.extend([
 ["川","せん","河川","かせん"],["金","きん","金曜日","きんようび"],
 ["十","じゅう","十月","じゅうがつ"],["昨","さく","昨年","さくねん"],
 ["明","めい","説明","せつめい"],["帰","き","帰国","きこく"],
 ["会","かい","会社","かいしゃ"],["買","ばい","売買","ばいばい"],
 ["近","きん","近所","きんじょ"],["遠","えん","遠足","えんそく"],
 ["乗","じょう","乗車","じょうしゃ"],["降","こう","下降","かこう"],
 ["道","どう","道路","どうろ"],["地","ち","地下鉄","ちかてつ"],
 ["図","ず","地図","ちず"],["図","と","図書館","としょかん"],
 ["切","せつ","親切","しんせつ"],["働","どう","労働","ろうどう"],
 ["起","き","起立","きりつ"],["寝","しん","寝室","しんしつ"],
 ["洗","せん","洗濯","せんたく"],["使","し","使用","しよう"],
 ["待","たい","招待","しょうたい"],["作","さく","作文","さくぶん"],
 ["風","ふう","台風","たいふう"],["海","かい","海外","かいがい"],
 ["春","しゅん","春分","しゅんぶん"],["夏","か","夏季","かき"],
 ["秋","しゅう","秋分","しゅうぶん"],["冬","とう","冬季","とうき"],
 ["牛","ぎゅう","牛乳","ぎゅうにゅう"],["乳","にゅう","牛乳","ぎゅうにゅう"],
 ["菜","さい","野菜","やさい"],["果","か","結果","けっか"],
 ["物","ぶつ","動物","どうぶつ"],["味","み","意味","いみ"],
 ["美","び","美術","びじゅつ"],["注","ちゅう","注意","ちゅうい"],
 ["計","けい","時計","とけい"],["家","か","家族","かぞく"],
 ["姉","し","姉妹","しまい"],
 ["親","しん","親切","しんせつ"],
 ["両","りょう","両親","りょうしん"],["好","こう","好物","こうぶつ"],
 ["短","たん","短文","たんぶん"],["楽","がく","音楽","おんがく"],
 ["楽","らく","楽園","らくえん"],["早","そう","早朝","そうちょう"],
 ["寒","かん","寒気","かんき"],["暑","しょ","暑中","しょちゅう"],
 ["病","びょう","病院","びょういん"],
 ["建","けん","建築","けんちく"],
 ["町","ちょう","町内","ちょうない"],["角","かく","三角","さんかく"],
 ["内","ない","案内","あんない"],["教","きょう","教室","きょうしつ"],
 ["宿","しゅく","宿題","しゅくだい"],["質","しつ","質問","しつもん"],
 ["問","もん","問題","もんだい"],["答","とう","回答","かいとう"],
 ["紙","し","用紙","ようし"],["写","しゃ","写真","しゃしん"],
 ["歌","か","歌手","かしゅ"],["習","しゅう","練習","れんしゅう"],
 ["遊","ゆう","遊園地","ゆうえんち"],["強","きょう","勉強","べんきょう"]
])
# A few listed examples may not contain the exact target reading (e.g.
# irregular compounds); reject rather than silently substitute them.
def supplemental_targets(words,banks):
    out={w:set(rs) for w,rs in words.items()}
    allowed={(k["word"],r) for k in banks["kanji"] for r in k["readings"]}
    for (char,reading),form in READING_FORMS.items():
        if (char,reading) in allowed and char in form:
            out.setdefault(form,set()).add(reading)
    for char,reading,word,yomi in COMPOUND_EXAMPLES:
        if (char,reading) in allowed and char in word and reading in yomi:
            out.setdefault(word,set()).add(yomi)
    return out

def production_coverage(banks,existing,index):
    exact=set(existing)|{tuple(k.split("|",1)) for k in index["pairs"]}
    report={}
    for category in ("vocab","kanji"):
        pairs={(w["word"],r) for w in banks[category] for r in w["readings"]}
        missing=sorted(pairs-exact)
        unknown=[w for w in banks[category] if not w["readings"]]
        report[category]={"entries":len(banks[category]),"readingPairs":len(pairs),"coveredReadingPairs":len(pairs&exact),"missingReadingPairs":missing,"entriesWithoutKanaReading":unknown}
    report["kanji"]["compoundExamples"]=len(index["compoundExampleLabels"])
    report["kanji"]["additionalReadingSamples"]=len(index["readingSamples"])
    report["kanji"]["coveredWithReadingSamples"]=report["kanji"]["coveredReadingPairs"]+len(index["readingSamples"])
    scripts=set(banks["listening"])
    full=set(index["sentences"])&scripts
    assembled=set()
    for script,turns in banks.get("listeningTurns",{}).items():
        if script in scripts-full and turns and all(t["text"] in index["sentences"] or (t["pieces"] and all(p in index["sentences"] for p in t["pieces"])) for t in turns):
            assembled.add(script)
    report["listening"]={"uniqueScripts":len(scripts),"exactFullScriptRecordings":len(full),"missingFullScripts":sorted(scripts-full),
                         "assembledScriptRecordings":len(assembled),"assembledScripts":sorted(assembled),"fullyRecordedPlaybackScripts":len(full|assembled)}

    return report


# Optional supplemental source: match full transcripts and explicitly licensed
# recordings from self-reported native Japanese speakers, never guess readings.
def tatoeba_candidates(targets,native_rows,sentence_rows,audio_rows):
    native={r[2] for r in native_rows if len(r)>=3 and r[0]=="jpn" and r[1]=="5" and r[2]}
    targets=set(targets)
    sentences={r[0]:(r[2],r[3]) for r in sentence_rows if len(r)>=4 and r[0].isascii() and r[0].isdigit() and r[1]=="jpn" and r[2] in targets}
    result={}
    for r in audio_rows:
        if len(r)<5:
            continue
        sid,aid,user,lic,credit=r[:5]
        license=license_url(lic)
        if sid not in sentences or not aid.isascii() or not aid.isdigit() or user not in native or not license:
            continue
        script,author=sentences[sid]
        result.setdefault(script,[]).append((sid,aid,user,license,credit,author))
    return result

def tatoeba_table(name):
    raw=fetch(BASE+"per_language/jpn/jpn_"+name+".tsv.bz2",32*1024*1024)
    with bz2.BZ2File(io.BytesIO(raw)) as stream:
        decoded=stream.read(128*1024*1024+1)
    if len(decoded)>128*1024*1024:
        raise ValueError("Tatoeba table exceeds unpacked limit")
    return [line.split("\t") for line in decoded.decode("utf-8").splitlines()],digest(raw)

def tatoeba_import(targets,index):
    missing=set(targets)-set(index["sentences"])
    if not missing:
        return [],{"status":"no-missing-targets","candidateScripts":0}
    try:
        native,nsha=tatoeba_table("user_languages")
        sentences,ssha=tatoeba_table("sentences_detailed")
        audio,asha=tatoeba_table("sentences_with_audio")
        candidates=tatoeba_candidates(missing,native,sentences,audio)
    except (OSError,ValueError,EOFError) as e:
        print("Tatoeba source unavailable:",str(e),flush=True)
        return [],{"status":"unavailable","candidateScripts":0}
    records=[]
    for script,choices in sorted(candidates.items())[:100]:
        for sid,aid,user,license,credit,author in sorted(choices,key=lambda x:int(x[1]))[:2]:
            url="https://tatoeba.org/audio/download/"+aid
            try:
                clip=fetch(url,2*1024*1024)
                if len(clip)<200 or not (clip.startswith(b"ID3") or (clip[0]==255 and clip[1]&224==224)):
                    raise ValueError("Not MP3")
            except (OSError,ValueError) as e:
                print("Tatoeba clip skipped",aid,str(e),flush=True)
                continue
            sha=digest(clip)
            filename=sha+".mp3"
            (OUT/filename).write_bytes(clip)
            index["sentences"][script]=filename
            records.append({"source":"Tatoeba","sentence":script,"sentenceId":sid,"audioId":aid,
                            "speaker":user,"nativeLevel":"self-reported 5","license":license,
                            "attributionUrl":credit if credit and credit!="\\N" else "https://tatoeba.org/en/sentences/show/"+sid,
                            "sentenceAuthor":author,"sourceUrl":url,"file":filename,"sha256":sha,"size":len(clip)})
            break
    return records,{"status":"ok","candidateScripts":len(candidates),"nativeTableSHA256":nsha,
                    "sentenceTableSHA256":ssha,"audioTableSHA256":asha,"recordings":len(records)}


# Explicit orthographic variants of the same lexeme with the same yomi.
# No general kanji->kana substitution: that would match unrelated homophones.
WORD_SPELLINGS=[
 ("おいしい","美味しい","おいしい"),("きれい","綺麗","きれい"),
 ("できる","出来る","できる"),("ほしい","欲しい","ほしい"),
 ("わかる","分かる","わかる"),
 ("たくさん","沢山","たくさん"),("いろいろ","色々","いろいろ"),
 ("ときどき","時々","ときどき"),("いっしょ","一緒","いっしょ"),
 ("いっしょに","一緒に","いっしょに"),("こども","子ども","こども"),
 ("こども","子供","こども"),("子供","子ども","こども"),
 ("かばん","鞄","かばん"),("ちゃわん","茶碗","ちゃわん"),
 ("にぎやか","賑やか","にぎやか"),("あさって","明後日","あさって"),
 ("ありがとう","有難う","ありがとう"),("ください","下さい","ください"),
 ("おはよう","お早う","おはよう"),("ごはん","ご飯","ごはん"),
 ("御飯","ご飯","ごはん"),("おちゃ","お茶","おちゃ"),
 ("御茶","お茶","おちゃ"),("おなか","お腹","おなか"),
 ("おふろ","お風呂","おふろ"),("おみやげ","お土産","おみやげ"),
 ("おかし","お菓子","おかし"),("おかね","お金","おかね"),
 ("おてあらい","お手洗い","おてあらい"),("おべんとう","お弁当","おべんとう"),
 ("おとうさん","お父さん","おとうさん"),("おかあさん","お母さん","おかあさん"),
 ("おにいさん","お兄さん","おにいさん"),("おねえさん","お姉さん","おねえさん"),
 
 ("ともだち","友達","ともだち"),("友だち","友達","ともだち"),
 ("たまご","卵","たまご"),
 ("めがね","眼鏡","めがね"),("メガネ","眼鏡","めがね"),
 ("くつ","靴","くつ"),("かさ","傘","かさ"),("かぎ","鍵","かぎ"),
 ("はがき","葉書","はがき"),("はがき","ハガキ","はがき"),
 ("つくえ","机","つくえ"),("いす","椅子","いす"),("まど","窓","まど"),
 ("ねこ","猫","ねこ"),("いぬ","犬","いぬ"),("うさぎ","兎","うさぎ"),
 ("みかん","蜜柑","みかん"),("りんご","林檎","りんご"),
 ("リンゴ","りんご","りんご"),("いちご","苺","いちご"),
 ("ぶどう","葡萄","ぶどう"),("さくら","桜","さくら"),
 ("おもしろい","面白い","おもしろい"),("つまらない","詰まらない","つまらない"),
 ("むずかしい","難しい","むずかしい"),
 ("あぶない","危ない","あぶない"),("すき","好き","すき"),
 ("きらい","嫌い","きらい"),("しずか","静か","しずか"),
 ("たいへん","大変","たいへん"),("だいじょうぶ","大丈夫","だいじょうぶ"),
 ("いろ","色","いろ"),("ひらがな","平仮名","ひらがな"),
 ("かたかな","片仮名","かたかな"),("カタカナ","片仮名","かたかな"),
 ("ふりがな","振り仮名","ふりがな"),("はじめて","初めて","はじめて"),
 ("はじめまして","初めまして","はじめまして"),("すぐ","直ぐ","すぐ"),
 ("ぜんぶ","全部","ぜんぶ"),("いつも","何時も","いつも"),
 ("なぜ","何故","なぜ"),("どうして","如何して","どうして"),
 
 
 ("いろんな","色んな","いろんな"),("いろいろな","色々な","いろいろな"),
 ("あまり","余り","あまり"),("なるほど","成程","なるほど"),
 ("たぶん","多分","たぶん"),("もちろん","勿論","もちろん"),
 ("ほんとう","本当","ほんとう"),("本当に","ほんとうに","ほんとうに"),
 ("ちがう","違う","ちがう"),("おぼえる","覚える","おぼえる"),
 ("おしえる","教える","おしえる"),("ならう","習う","ならう"),
 ("うたう","歌う","うたう"),("あそぶ","遊ぶ","あそぶ"),
 ("きょう","今日","きょう"),("きのう","昨日","きのう"),
 ("あした","明日","あした"),("あす","明日","あす"),
 ("おととい","一昨日","おととい"),("おととし","一昨年","おととし"),
 ("ことし","今年","ことし"),("らいねん","来年","らいねん"),
 ("けさ","今朝","けさ"),("こんばん","今晩","こんばん"),
 ("いま","今","いま"),("ひとつ","一つ","ひとつ"),("ふたつ","二つ","ふたつ"),
 ("みっつ","三つ","みっつ"),("よっつ","四つ","よっつ"),
 ("いつつ","五つ","いつつ"),("むっつ","六つ","むっつ"),
 ("ななつ","七つ","ななつ"),("やっつ","八つ","やっつ"),
 ("ここのつ","九つ","ここのつ"),("とお","十","とお")
]
def spelling_sources(words,banks,existing,records,index):
    wanted={(e["word"],r) for e in banks["vocab"] for r in e["readings"]}-existing
    # Use only original or previously accepted records, not chained aliases.
    known={(r["word"],r["reading"]):r for r in records if "word" in r and "reading" in r and not r.get("readingSampleOnly")}
    result=[]
    for a,b,reading in WORD_SPELLINGS:
        for word,source in ((a,b),(b,a)):
            if (word,reading) not in wanted:
                continue
            src=known.get((source,reading))
            if not src:
                continue
            record=dict(src,word=word,sourceSpelling=src.get("sourceSpelling",source),
                        spellingAliasOf=source,spellingAliasReading=reading)
            index["pairs"][word+"|"+reading]=record["file"]
            result.append(record)
            wanted.remove((word,reading))
    return result
def locked_spelling_sources(lock):
    # Verify source bytes before exposing them through the extra local player.
    wanted={(s,r) for a,b,r in WORD_SPELLINGS for s in (a,b)}
    out=[]
    for r in lock["records"]:
        word,reading=r["word"],kana(r["reading"])
        if (word,reading) not in wanted:
            continue
        p=ROOT/"www/assets/word-audio"/(r["sha"]+".mp3")
        audio=p.read_bytes()
        if len(audio)!=r["size"] or hashlib.sha1(b"blob "+str(len(audio)).encode()+b"\0"+audio).hexdigest()!=r["sha"]:
            raise RuntimeError("Spelling variant source integrity failure")
        sha=digest(audio);filename=sha+".mp3"
        (OUT/filename).write_bytes(audio)
        out.append({"source":"Tofugu and WaniKani","word":word,"reading":reading,"sourceFile":r["path"],"gitBlobSHA1":r["sha"],
                    "license":"https://creativecommons.org/licenses/by-sa/4.0/","attributionUrl":"https://github.com/"+TF_REPO+"/tree/"+TF_REF,
                    "file":filename,"sha256":sha,"size":len(audio)})
    return out

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    index={"plain":{},"pairs":{},"sentences":{},"readingSamples":{},"readingSampleLabels":{},"compoundExampleLabels":{},"compoundExampleReadings":{}}
    words,targets=get_targets()
    legacy_pairs={(w,r) for w,rs in words.items() for r in rs}
    banks=json.loads(subprocess.check_output(['node',str(ROOT/'scripts/collect-audio-targets.cjs')],cwd=ROOT))
    for entry in banks['vocab']+banks['kanji']:
        if entry['readings']:
            words.setdefault(entry['word'],set()).update(entry['readings'])
    targets.update(banks['listening'])
    dialogue_targets={text for turns in banks.get('listeningTurns',{}).values() for t in turns for text in [t['text'],*t['pieces']] if text}
    targets.update(dialogue_targets)
    seed=(ROOT/"www/js/n5-native-listening.js").read_text(encoding="utf-8")
    tasks=json.loads(seed.split("const rows=",1)[1].split(";\n",1)[0])
    targets.update(r[1] for r in tasks)
    a1a2_data=(ROOT/"www/js/n5-a1a2-data.js").read_text(encoding="utf-8")
    a1a2_rows=json.loads(a1a2_data.split("const rows=",1)[1].split(";\n",1)[0])
    a1a2_targets={r["text"] for r in a1a2_rows}
    targets.update(a1a2_targets)
    lock=json.loads((ROOT/"data/word-audio-lock.json").read_text(encoding="utf-8"))
    existing={(r["word"],kana(r["reading"])) for r in lock["records"]}
    sentence_records,tufs=tufs_import(targets,tasks,index)
    tatoeba,tatoeba_meta=tatoeba_import(set(banks['listening'])|dialogue_targets|{r[1] for r in tasks}|a1a2_targets,index)
    sentence_records.extend(tatoeba)
    source_targets=supplemental_targets(words,banks)
    word_records,ka=kanji_alive(source_targets,existing,index)
    first_covered=existing|{(r['word'],r['reading']) for r in word_records}
    tofugu,tf=tofugu_extra(source_targets,first_covered,index)
    word_records.extend(tofugu)
    first_covered.update((r['word'],r['reading']) for r in tofugu)
    additional,tv=tufs_vocab(source_targets,first_covered,index)
    word_records.extend(additional)
    now_covered=existing|{(r["word"],r["reading"]) for r in word_records}
    ll,ll_samples=lingua_libre(words,now_covered,banks,index)
    adapted,adapted_meta=adapted_lingua(words,now_covered|{(r['word'],r['reading']) for r in ll if not r.get('readingSampleOnly')},banks,index,ll_samples)
    ll.extend(adapted)
    ll_exact=[r for r in ll if not r.get("readingSampleOnly")]
    word_records.extend(ll_exact)
    locked_alias_sources=locked_spelling_sources(lock)
    aliases=spelling_sources(words,banks,existing|{(r['word'],r['reading']) for r in word_records},word_records+locked_alias_sources,index)
    retained={r["file"] for r in word_records+aliases+sentence_records+ll}
    for r in locked_alias_sources:
        if r["file"] not in retained:
            (OUT/r["file"]).unlink(missing_ok=True)
    word_records.extend(aliases)
    sample_records=reading_samples(banks,lock,word_records,ll_samples,index)
    compound_examples(banks,lock,word_records,index)
    actual=set((w,r) for w,rs in words.items() for r in rs)
    combined=existing|{(r["word"],r["reading"]) for r in word_records}
    coverage={"existingWordRecords":len(lock["records"]),"additionalWordPairs":len(word_records),"reviewedSpellingAliasPairs":len(aliases),"supplementalExampleTargets":sum(len(rs) for rs in source_targets.values())-sum(len(rs) for rs in words.values()),"supplementalExampleRecords":sum((r["word"],r["reading"]) not in actual for r in word_records),
              "curriculumReadingPairs":len(actual),"coveredCurriculumReadingPairs":len(actual&combined),
              "linguaLibrePairs":len(ll_exact),"adaptedLinguaLibreRecordings":len(adapted),"additionalKanjiReadingSamples":len(index["readingSamples"]),"compoundReadingExamples":len(index["compoundExampleLabels"]),"tofuguAdditionalPairs":len(tofugu),"tufsVocabularyPairs":len(additional),"legacyCurriculumPairs":len(legacy_pairs),"coveredLegacyPairs":len(legacy_pairs&combined),"tatoebaRecordedSentences":len(tatoeba),"recordedSentences":len(sentence_records),"newListeningTasks":sum(r[1] in index["sentences"] for r in tasks),"a1a2PracticeTasks":len(a1a2_rows),"a1a2RecordedTasks":sum(r["text"] in index["sentences"] for r in a1a2_rows)}
    manifest={"coverage":coverage,"wordSource":ka,"tufsVocabulary":tv,"tofuguAdditional":tf,"productionCoverage":production_coverage(banks,existing,index),"sentenceSource":tufs,"tatoebaSource":tatoeba_meta,"adaptedLinguaLibre":adapted_meta,"records":word_records+sentence_records+[r for r in ll if r.get("readingSampleOnly")]+sample_records,
              "unmatchedCurriculumReadingPairs":sorted(actual-combined)}
    INDEX.write_text("window.n5QuestRecordedIndex="+json.dumps(index,ensure_ascii=False).replace("<","\\u003c")+";\n",encoding="utf-8")
    (OUT/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    (OUT/"NOTICE.txt").write_text("Word recordings: Kanji alive and TUFS Basic Vocabulary (Bond, Nomoto, Morgado da Costa and Bond, 2020), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ , https://kanjialive.com/credits/ . TUFS Open Language Resources, Tokyo University of Foreign Studies, CC BY 4.0, https://malindo.aa-ken.jp/TUFSOpenLgResources.html . TALPCo: Nomoto, Okano, Moeljadi and Sawada (2018). Additional recordings from Tofugu and WaniKani are CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/ . Lingua Libre pronunciation by Higa4 and Fukujinzuke: individual licenses and source URLs are in manifest.json. Kana reading examples: FUN Japanese Learning, CC BY 4.0. Tatoeba audio: individual speaker, source and redistribution license in manifest.json. Original recordings are unmodified except local filenames. Lingua Libre adaptations by Kitsunebi are trimmed, normalized and converted to MP3; original speaker, license, source revision and adaptation credits are in manifest.json. Per-file attribution and hashes in manifest.json.\n",encoding="utf-8")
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
    required={r[1] for r in tasks if len(r)>10}
    missing_curated=required-set(index["sentences"])
    if missing_curated:
        raise RuntimeError("Missing curated TUFS recordings: "+repr(sorted(missing_curated)))
    print("Production coverage summary:",json.dumps({k:{a:b for a,b in v.items() if not isinstance(b,list)} for k,v in manifest["productionCoverage"].items()}),flush=True)
    if not word_records:
        raise RuntimeError("No additional Kanji alive clips imported")
if __name__=="__main__":
    import sys
    subprocess.run([sys.executable,str(ROOT/"scripts/prepare-japanese-font.py")],check=True)
    subprocess.run([sys.executable,str(ROOT/"scripts/prepare-writing-data.py")],check=True)
    main()
