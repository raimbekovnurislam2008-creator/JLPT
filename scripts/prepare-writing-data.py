"""Prepare ordered Japanese schoolbook stroke paths for the actual app curriculum."""
import io,json,re,subprocess,zipfile,xml.etree.ElementTree as ET
from pathlib import Path
from urllib.request import Request,urlopen
ROOT=Path(__file__).resolve().parent.parent
REV="9b39713b8901dbd8ac7fc69d27935168e3e44553"
URL="https://codeload.github.com/KanjiVG/kanjivg/zip/"+REV
def main():
    banks=json.loads(subprocess.check_output(["node",str(ROOT/"scripts/collect-audio-targets.cjs")],cwd=ROOT))
    wanted=sorted({row["word"] for row in banks["kanji"]})
    if not wanted or any(len(c)!=1 for c in wanted):raise ValueError("Invalid curriculum kanji")
    with urlopen(Request(URL,headers={"User-Agent":"N5Quest-build/1.0"}),timeout=120) as r:
        raw=r.read(64*1024*1024+1)
    if len(raw)>64*1024*1024:raise ValueError("KanjiVG archive too large")
    result={}
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        for char in wanted:
            code=f"{ord(char):05x}"
            member=f"kanjivg-{REV}/kanji/{code}.svg"
            if z.getinfo(member).file_size>512*1024:raise ValueError("Unexpected SVG size")
            svg=ET.fromstring(z.read(member))
            group=next(g for g in svg.iter() if g.get("id","").startswith("kvg:StrokePaths_"))
            paths=[]
            for p in group.iter():
                if p.tag.rsplit("}",1)[-1]!="path":continue
                d=p.get("d","")
                if not re.fullmatch(r"[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE.,+\s-]+",d):raise ValueError("Invalid SVG path "+char)
                paths.append(d)
            if not paths:raise ValueError("Missing stroke paths "+char)
            result[char]=paths
    output=ROOT/"www/js/n5-writing-kanji-extra.js"
    output.write_text("/* KanjiVG, Ulrich Apel and contributors; CC BY-SA 3.0. Ordered path extraction from revision "+REV+". */\nwindow.n5QuestWritingKanjiExtra="+json.dumps(result,ensure_ascii=False,separators=(",",":"))+";\n",encoding="utf-8")
    print("Verified ordered KanjiVG coverage:",len(result),"curriculum kanji",flush=True)
if __name__=="__main__":main()
