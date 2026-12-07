"""Package Sazanami Mincho Regular from a checksum-pinned original distribution."""
import hashlib, io, json, struct, tarfile
from pathlib import Path
from urllib.request import Request, urlopen

ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/"www/assets/fonts"
ARCHIVE_SHA="3467ce2f70a9a3fbbf8d4d97355a2f334a6351baa6722251403637a8cbebf6b7"
APPROVED_SHA="8dca19c6a6d2a3c8c3e13fe604de05ce1ad2ddab9bb7f4318ba0c796d83d4257"
SOURCES=(
 "https://mirror.slackbuilds.org/slackware/slackware64-13.1/source/x/sazanami-fonts-ttf/sazanami-20040629.tar.bz2",
 "https://ftp.riken.jp/Linux/slackware/slackware-15.0/source/x/sazanami-fonts-ttf/sazanami-20040629.tar.bz2",
 "https://ftp.lysator.liu.se/gentoo/distfiles/95/sazanami-20040629.tar.bz2",
)
def digest(data): return hashlib.sha256(data).hexdigest()
def download():
    for url in SOURCES:
        try:
            with urlopen(Request(url,headers={"User-Agent":"N5Quest-build/1.0"}),timeout=25) as response:
                if not response.url.startswith("https://"): raise ValueError("Non-HTTPS redirect")
                data=response.read(10*1024*1024+1)
            if digest(data)!=ARCHIVE_SHA: raise ValueError("Archive checksum mismatch")
            return data
        except (OSError,ValueError) as e:
            print("Font mirror failed:",url,str(e),flush=True)
    raise RuntimeError("No verified Sazanami archive available")
def validate_font(data):
    # The original release archive is the trust anchor, not a renamed copy
    # downloaded from an unknown font mirror. Confirm family/style/version too.
    if len(data)<12 or data[:4]!=b"\x00\x01\x00\x00":
        raise ValueError("Expected TrueType font")
    count=struct.unpack_from(">H",data,4)[0]
    names={}
    for i in range(count):
        tag,checksum,offset,length=struct.unpack_from(">4sIII",data,12+i*16)
        if tag!=b"name": continue
        table=data[offset:offset+length]
        _,n,strings=struct.unpack_from(">HHH",table,0)
        for j in range(n):
            platform,encoding,language,name_id,size,start=struct.unpack_from(">HHHHHH",table,6+j*12)
            if platform not in (0,3) or name_id not in (1,2,5): continue
            raw=table[strings+start:strings+start+size]
            try: value=raw.decode("utf-16-be").strip().casefold()
            except UnicodeError: continue
            names.setdefault(name_id,set()).add(value)
    if "sazanami mincho" not in names.get(1,set()) or "regular" not in names.get(2,set()) or not any("001.000" in v for v in names.get(5,set())):
        raise ValueError("Unexpected Sazanami family, style or version: "+repr(names))
    return True
def unpack(data):
    if digest(data)!=ARCHIVE_SHA: raise ValueError("Unverified archive")
    font=None; notices=[]
    with tarfile.open(fileobj=io.BytesIO(data),mode="r:bz2") as tar:
        for member in tar.getmembers():
            if not member.isfile(): continue
            p=Path(member.name)
            if p.name=="sazanami-mincho.ttf":
                if member.size>12*1024*1024: raise ValueError("Unexpected font size")
                font=tar.extractfile(member).read()
            elif (p.name=="README" or "doc" in p.parts) and member.size<=1024*1024:
                notices.append((member.name,tar.extractfile(member).read()))
    if font is None:
        raise ValueError("Sazanami Mincho font missing from verified archive")
    validate_font(font)
    if not any(Path(name).name=="README" for name,_ in notices): raise ValueError("Original licence README missing")
    return font,notices
def main():
    font,notices=unpack(download())
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/"sazanami-mincho.ttf").write_bytes(font)
    # Preserve original upstream copyright notices, documentation and licence bytes.
    (OUT/"SAZANAMI-LICENSE.txt").write_bytes(b"\n\n".join(name.encode("utf-8")+b"\n"+raw for name,raw in notices))
    provenance={"archiveSHA256":ARCHIVE_SHA,"fontSHA256":digest(font),"uploadedSHA256":APPROVED_SHA,"exactUploadedBytes":digest(font)==APPROVED_SHA,"family":"Sazanami Mincho","style":"Regular","version":"001.000","source":"sazanami-20040629"}
    (OUT/"SAZANAMI-PROVENANCE.json").write_text(json.dumps(provenance,indent=2)+"\n",encoding="utf-8")
    print("Verified Sazanami Mincho from pinned distribution:",json.dumps(provenance),flush=True)
if __name__=="__main__": main()
