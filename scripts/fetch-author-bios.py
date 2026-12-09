"""Fetch biography excerpts and further-reading links for each author page.

For every person in data/authors.json with a Wikidata ID, writes to
data/author-bios.json:

- lead: the opening paragraphs of the English Wikipedia article, as plain
  text (Wikipedia text is CC BY-SA; the page credits and links it).
- links: reference works that have an entry on the person, from Wikidata
  identifiers: Stanford Encyclopedia of Philosophy, Internet Encyclopedia of
  Philosophy, Britannica, Oxford DNB, Project Gutenberg, Wikisource.

Usage: python3 scripts/fetch-author-bios.py
"""

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
UA = {"User-Agent": "research-site-author-lookup/0.1 (Python urllib)"}

# Wikidata property -> (name, URL pattern)
REFS = {
    "P3123": ("Stanford Encyclopedia of Philosophy", "https://plato.stanford.edu/entries/{}/"),
    "P5088": ("Internet Encyclopedia of Philosophy", "https://iep.utm.edu/{}/"),
    "P1417": ("Encyclopaedia Britannica", "https://www.britannica.com/{}"),
    "P1415": ("Oxford Dictionary of National Biography", "https://www.oxforddnb.com/view/article/{}"),
    "P1938": ("Project Gutenberg", "https://www.gutenberg.org/ebooks/author/{}"),
}


def get(url):
    req = urllib.request.Request(url, headers=UA)
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if e.code == 429 or e.code >= 500:
                time.sleep(int(e.headers.get("Retry-After") or 0) or 10 * (attempt + 1))
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            time.sleep(2)
    return None


def unspoken(text):
    """Drop pronunciation respellings and IPA from the opening bracket: "( TROL-əp; 24 April" -> "(24 April"."""
    text = re.sub(r"\(\s+[^()\d;]*?(\([^()]*\)[^()\d;]*?)?;\s*", "(", text, count=1)
    text = re.sub(r"(?:[A-Z][a-z]+(?: [A-Z][a-z]+)?: )?\[[^\]]*\]\s*;\s*", "", text)
    text = re.sub(r";?\s*(?:[A-Z][a-z]+: )?\[[^\]]*\]\s*(?=\))", "", text)
    return text


def clean(text):
    # Drop pronunciation guides and empty brackets left by stripped markup.
    text = unspoken(text)
    text = re.sub(r"\s*\(\s*[;,]?\s*\)", "", text)
    text = re.sub(r"\(\s*[;,]\s*", "(", text)
    text = re.sub(r"[ \t]+", " ", text)
    paras = [p.strip() for p in text.split("\n") if p.strip()]
    return paras


def leads(titles):
    out = {}
    for i in range(0, len(titles), 20):
        chunk = titles[i : i + 20]
        q = urllib.parse.urlencode({
            "action": "query", "format": "json", "formatversion": 2, "redirects": 1,
            "prop": "extracts", "exintro": 1, "explaintext": 1, "exlimit": 20,
            "titles": "|".join(chunk),
        })
        data = get(f"https://en.wikipedia.org/w/api.php?{q}") or {}
        norm = {n["to"]: n["from"] for n in data.get("query", {}).get("normalized", [])}
        redir = {r["to"]: r["from"] for r in data.get("query", {}).get("redirects", [])}
        for p in data.get("query", {}).get("pages", []):
            t = p.get("title")
            src = redir.get(t, t)
            src = norm.get(src, src)
            if p.get("extract"):
                out[src] = clean(p["extract"])
        time.sleep(0.5)
    return out


def claims(qids):
    out = {}
    for i in range(0, len(qids), 50):
        chunk = qids[i : i + 50]
        q = urllib.parse.urlencode({
            "action": "wbgetentities", "format": "json", "ids": "|".join(chunk),
            "props": "claims|sitelinks", "sitefilter": "enwikisource",
        })
        data = get(f"https://www.wikidata.org/w/api.php?{q}") or {}
        for qid, ent in data.get("entities", {}).items():
            links = []
            for prop, (name, pattern) in REFS.items():
                for c in ent.get("claims", {}).get(prop, [])[:1]:
                    v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
                    if isinstance(v, str):
                        links.append({"name": name, "url": pattern.format(v)})
            ws = ent.get("sitelinks", {}).get("enwikisource")
            if ws:
                links.append({"name": "Wikisource", "url": "https://en.wikisource.org/wiki/" + urllib.parse.quote(ws["title"].replace(" ", "_"))})
            out[qid] = links
        time.sleep(0.5)
    return out


def main():
    people = json.loads((DATA / "authors.json").read_text())["people"]
    people = [p for p in people if p.get("wikidata")]
    titles = {}
    for p in people:
        if p.get("url"):
            titles[p["id"]] = urllib.parse.unquote(p["url"].rsplit("/wiki/", 1)[-1]).replace("_", " ")
    lead = leads(sorted(set(titles.values())))
    refs = claims([p["wikidata"] for p in people])
    bios = {}
    for p in people:
        bios[p["id"]] = {
            "lead": lead.get(titles.get(p["id"], ""), []),
            "links": refs.get(p["wikidata"], []),
        }
    out = {
        "note": "Built by scripts/fetch-author-bios.py. Leads are from English Wikipedia (CC BY-SA 4.0); links from Wikidata identifiers.",
        "bios": bios,
    }
    (DATA / "author-bios.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    n = sum(1 for b in bios.values() if b["lead"])
    print(f"{len(bios)} people, {n} with a lead, {sum(len(b['links']) for b in bios.values())} links")


if __name__ == "__main__":
    main()
