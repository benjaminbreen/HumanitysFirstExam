"""Link each quotation to its place in the online source.

  python3 scripts/source-links.py

For every passage in data/passages.json, find the downloaded text it was
copied from (trial/corpus/canon/texts/, listed in manifest.json), then build a
link that opens the online copy at the quotation:

  archive.org   the book viewer's search inside (?q="phrase"), which opens
                at the page and highlights the words
  HathiTrust    full-text search within the volume
  other pages   a text fragment (#:~:text=start,end), which scrolls to the
                quotation and highlights it in current browsers

Phrases are runs of plain words (no punctuation) checked against the
downloaded text, so they match the online copy. Writes data/source-links.json.
"""
import json
import re
from pathlib import Path
from urllib.parse import quote, urlparse, parse_qs

ROOT = Path(__file__).resolve().parent.parent
TEXTS = ROOT / "trial/corpus/canon/texts"
MANIFEST = {m["id"]: m for m in json.loads((ROOT / "trial/corpus/canon/manifest.json").read_text())}
WORKS = {w["id"]: w for w in json.loads((ROOT / "data/works.json").read_text())["works"]}
PASSAGES = json.loads((ROOT / "data/passages.json").read_text())["passages"]



def norm(s):
    s = re.sub(r"[‘’´`]", "'", re.sub(r"[“”]", '"', s))
    return re.sub(r"\s+", " ", s).strip().lower()


_cache = {}


def text(tid):
    if tid not in _cache:
        f = TEXTS / f"{tid}.txt"
        _cache[tid] = norm(f.read_text(errors="replace")) if f.exists() else ""
    return _cache[tid]


def segments(p):
    return [x for x in re.split(r"\s*(?:…|\.\.\.|\[\.\.\.\])\s*", p["original"]) if x.strip()]


def find_text(p):
    """The manifest id of the downloaded text that holds most of the quotation's
    word runs (whole-segment matching fails on italics marks and line-end hyphens)."""
    probes = [norm(" ".join(r[:5])) for seg in segments(p) for r in runs(seg) if len(r) >= 4][:8]
    if not probes:  # unspaced scripts (Chinese): a stretch of the first segment
        probes = [norm(segments(p)[0])[:20]]
    w = WORKS.get(p["work"]) or {}
    ids = [t["id"] for t in w.get("texts", [])]
    need = min(2, len(probes))
    best, score = None, 0
    # The work's own texts first, then other downloads by the same author.
    same = [i for i, m in MANIFEST.items() if i not in ids and m.get("author") == w.get("author")]
    for group in (ids, same):
        for tid in group:
            n = sum(x in text(tid) for x in probes)
            if n > score:
                best, score = tid, n
        if score >= need:
            return best
    return None


def runs(seg):
    """Runs of plain words between punctuation marks, in order."""
    # Apostrophes and hyphens tokenize differently online, so a word with
    # one ends the run, as does any punctuation mark.
    out, cur = [], []
    for tok in re.findall(r"\S+", seg):
        word = re.fullmatch(r"[^\W\d_]+", tok)
        if word:
            cur.append(tok)
        trail = re.fullmatch(r"([^\W\d_]+)[^\w\s]+", tok)
        if trail and len(trail.group(1)) == len(tok.rstrip(".,;:!?»”\")'")):
            cur.append(trail.group(1))
        if not word:
            if cur:
                out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def phrase(seg, hay, last=False):
    """Words from the segment that occur exactly once in the text: the first
    (or last) such run, from 5 words up to 8 if shorter ones repeat."""
    rs = [r for r in runs(seg) if len(r) >= 4]
    for n in (5, 6, 8):
        for r in reversed(rs) if last else rs:
            ws = r[-n:] if last else r[:n]
            if hay.count(norm(" ".join(ws))) == 1:
                return " ".join(ws)
    return None


def link(p):
    tid = find_text(p)
    w = WORKS.get(p["work"]) or {}
    if not tid:
        # Copied from a text outside the corpus: link the work's own copy.
        return {"url": w["textUrl"], "exact": False, "text": None} if w.get("textUrl") else None
    m = MANIFEST[tid]
    url = m.get("text_url")
    if not url:
        return None
    hay = text(tid)
    segs = segments(p)
    start = phrase(segs[0], hay)
    if not start and len(segs[0]) and not re.search(r"\s", segs[0][:20]):
        start = norm(segs[0])[:12] if norm(segs[0])[:12] in hay else None
    if not start:
        return {"url": url, "exact": False, "text": tid}
    host = urlparse(url).hostname.removeprefix("www.")
    if host.endswith("archive.org"):
        ident = re.search(r"/details/([^/?#]+)", url)
        if not ident:
            return {"url": url, "exact": False, "text": tid}
        return {"url": f"https://archive.org/details/{ident.group(1)}?q={quote(chr(34) + start + chr(34))}", "exact": True, "text": tid}
    if host == "babel.hathitrust.org":
        hid = parse_qs(urlparse(url).query).get("id", [None])[0]
        if hid:
            return {"url": f"https://babel.hathitrust.org/cgi/pt/search?q1={quote(start)}&id={hid}", "exact": True, "text": tid}
    if host == "gutenberg.org":
        g = re.search(r"/ebooks/(\d+)", url)
        if g:
            url = f"https://www.gutenberg.org/cache/epub/{g.group(1)}/pg{g.group(1)}-images.html"
    end = phrase(segs[-1], hay, last=True)
    enc = lambda s: quote(s, safe="")
    frag = enc(start)
    if end and end != start and hay.find(norm(end)) > hay.find(norm(start)):
        frag += "," + enc(end)
    # Texts downloaded from several pages: the link opens the first page only.
    pages = re.search(r"\((\d+) (?:pages|sections|chapter pages)\)", m.get("method", ""))
    exact = not (pages and int(pages.group(1)) > 1)
    return {"url": f"{url.split('#')[0]}#:~:text={frag}", "exact": exact, "text": tid}


def main():
    out, missing = {}, []
    for p in PASSAGES:
        if not p.get("work"):
            continue
        r = link(p)
        if r:
            out[p["id"]] = r
        else:
            missing.append(p["id"])
    (ROOT / "data/source-links.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    exact = sum(r["exact"] for r in out.values())
    print(f"{len(out)} linked ({exact} to the passage), {len(missing)} without a link:", ", ".join(missing))


if __name__ == "__main__":
    main()
