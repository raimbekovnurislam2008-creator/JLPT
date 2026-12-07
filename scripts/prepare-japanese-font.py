"""Package the approved Sazanami Mincho font from a checksum-pinned public upstream archive."""
import hashlib, io, os, tarfile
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
    if font is None or digest(font)!=APPROVED_SHA:
        raise ValueError("Upstream font does not match the exact user-approved Sazanami Mincho file")
    if not any(Path(name).name=="README" for name,_ in notices): raise ValueError("Original licence README missing")
    return font,notices
def main():
    font,notices=unpack(download())
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/"sazanami-mincho.ttf").write_bytes(font)
    # Preserve original upstream copyright notices, documentation and licence bytes.
    (OUT/"SAZANAMI-LICENSE.txt").write_bytes(b"\n\n".join(name.encode("utf-8")+b"\n"+raw for name,raw in notices))
    print("Verified exact Sazanami Mincho SHA256:",digest(font),flush=True)
if __name__=="__main__": main()
