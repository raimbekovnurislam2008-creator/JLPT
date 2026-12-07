"""Build-only Tatoeba import. Only exact text and explicitly reusable recordings
from contributors reporting Japanese at native level are accepted.
The exported archive hashes and recording hashes are stored with attribution.
No external URLs are played by the application.
"""
import bz2, csv, hashlib, io, json, re, tarfile, unicodedata
from pathlib import Path
from urllib.request import Request, urlopen, HTTPRedirectHandler, build_opener
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "www/assets/recorded"
INDEX = ROOT / "www/js/n5-recorded-index.js"
BASE = "https://downloads.tatoeba.org/exports/"
HOSTS = {"downloads.tatoeba.org", "tatoeba.org", "audio.tatoeba.org", "www.tatoeba.org"}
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
def tsv_rows(text):
    return csv.reader(text, delimiter="\t", quoting=csv.QUOTE_NONE)
def archive_rows(data, expected):
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:bz2") as tf:
        members = [m for m in tf.getmembers() if m.isfile() and Path(m.name).name == expected]
        if len(members) != 1 or members[0].size > 256*1024*1024:
            raise ValueError("Unexpected archive")
        with tf.extractfile(members[0]) as f:
            yield from tsv_rows(io.TextIOWrapper(f, encoding="utf-8"))
def select(sentences, voices, audio, targets):
    natives = {row[2] for row in voices if len(row)>=3 and row[0]=="jpn" and row[1]=="5"}
    by_id = {}
    for row in sentences:
        if len(row)>=3 and row[1]=="jpn":
            sentence = norm(row[2])
        elif len(row)==2:  # the input archive is explicitly Japanese-only
            sentence = norm(row[1])
        else:
            continue
        if row[0].isdigit() and sentence in targets:
            by_id[row[0]] = sentence
    choices = {}
    matched_audio = native_audio = reusable_audio = 0
    licenses = {}
    for row in audio:
        if len(row)<5:
            continue
        sid, aid, speaker, lic, credit = row[:5]
        if sid not in by_id or not aid.isdigit():
            continue
        matched_audio += 1
        label = lic.strip() or "(unspecified)"
        licenses[label] = licenses.get(label, 0) + 1
        if speaker not in natives:
            continue
        native_audio += 1
        if not license_url(lic):
            continue
        reusable_audio += 1
        record = {"sentence":by_id[sid], "sentenceId":sid, "audioId":aid,
                  "speaker":speaker, "license":license_url(lic), "attributionUrl":credit,
                  "nativeLevel":"self-reported", "sentenceUrl":"https://tatoeba.org/en/sentences/show/"+sid}
        previous = choices.get(record["sentence"])
        if previous is None or int(aid)<int(previous["audioId"]):
            choices[record["sentence"]] = record
    diagnostics = {"nativeSpeakers":len(natives),"exactSentenceIds":len(by_id),"matchingAudio":matched_audio,"nativeAudio":native_audio,"reusableNativeAudio":reusable_audio,"matchingLicenses":licenses}
    print("Sentence selection diagnostics:", json.dumps(diagnostics, ensure_ascii=False), flush=True)
    return choices, diagnostics
def main():
    manifest = json.loads((OUT/"manifest.json").read_text(encoding="utf-8"))
    raw = INDEX.read_text(encoding="utf-8").strip()
    index = json.loads(raw.removeprefix("window.n5QuestRecordedIndex=").removesuffix(";"))
    targets = set(manifest["sentenceTargets"])
    seed = (ROOT/"www/js/n5-native-listening.js").read_text(encoding="utf-8")
    priority = [r[1] for r in json.loads(seed.split("const rows=",1)[1].split(";\n",1)[0])]
    a = fetch(BASE+"per_language/jpn/jpn_sentences.tsv.bz2", 16*1024*1024)
    b = fetch(BASE+"user_languages.tar.bz2", 16*1024*1024)
    c = fetch(BASE+"sentences_with_audio.tar.bz2", 64*1024*1024)
    with io.TextIOWrapper(bz2.BZ2File(io.BytesIO(a)), encoding="utf-8") as text:
        choices, diagnostics = select(tsv_rows(text), archive_rows(b,"user_languages.csv"),
                         archive_rows(c,"sentences_with_audio.csv"), targets)
    selected = sorted(choices, key=lambda x:(priority.index(x) if x in priority else len(priority), x))[:250]
    records = []
    for sentence in selected:
        r = choices[sentence]
        try:
            audio = fetch("https://tatoeba.org/audio/download/"+r["audioId"], 2*1024*1024)
            if len(audio)<200 or not (audio.startswith(b"ID3") or (audio[0]==255 and audio[1]&224==224)):
                raise ValueError("Not MP3")
        except Exception as e:
            print("Skipped", r["audioId"], str(e))
            continue
        sha = digest(audio)
        filename = sha+".mp3"
        (OUT/filename).write_bytes(audio)
        r.update(file=filename,sha256=sha,size=len(audio))
        index["sentences"][sentence] = filename
        records.append(r)
    manifest["sentenceSource"] = {"source":"Tatoeba", "exportsSHA256":{"sentences":digest(a),"speakers":digest(b),"audio":digest(c)},
                                  "records":records,"sourceMatches":len(choices),"maxPack":250,"selectionDiagnostics":diagnostics}
    manifest["coverage"]["recordedSentences"] = len(records)
    manifest["coverage"]["newListeningTasks"] = sum(x in index["sentences"] for x in priority)
    INDEX.write_text("window.n5QuestRecordedIndex="+json.dumps(index,ensure_ascii=False).replace("<","\\u003c")+";\n", encoding="utf-8")
    (OUT/"manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    with (OUT/"NOTICE.txt").open("a",encoding="utf-8") as f:
        f.write("\nTatoeba contributor audio; individual speaker, license, attribution URL, original sentence and SHA-256 in manifest.json. Source https://tatoeba.org/en/downloads. Recordings are unmodified.\n")
    print("Sentence coverage:", manifest["coverage"])
    if not records:
        raise RuntimeError("No eligible sentence recordings; do not publish a native-listening release")
if __name__ == "__main__":
    main()
