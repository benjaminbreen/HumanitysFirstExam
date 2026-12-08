"""Attach the quotations for the works Ben accepted on 20 Nov 2026.

  python3 scripts/add-institutional-quotes.py

The 87 works (100 stances) found in the Institutional Books search carry a
quotation in research/canon-candidates/additions.json, checked word for word
against the scan text when it was screened. scripts/build_data.py never read
it, so these stances showed only the summary. This edits data/passages.json
and data/stances.json in place (a full rebuild would undo later hand edits).
Running it again changes nothing.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CAND = ROOT / "research" / "canon-candidates"

works_f, st_f, pa_f = DATA / "works.json", DATA / "stances.json", DATA / "passages.json"
works = json.loads(works_f.read_text())["works"]
st_doc, pa_doc = json.loads(st_f.read_text()), json.loads(pa_f.read_text())
stances = {s["id"]: s for s in st_doc["stances"]}
have = {p["id"] for p in pa_doc["passages"]}

wid_of = {}
for w in works:
    for t in [w["title"], *w.get("otherTitles", [])]:
        wid_of[(w["author"], t)] = w["id"]

added, missing = 0, []
for a in json.loads((CAND / "additions.json").read_text()):
    if not a.get("quote") or not str(a.get("review", "")).startswith("accept"):
        continue
    wid = wid_of.get((a["author"], a["title"]))
    sid = f"{a['q'].lower()}-{wid}"
    st = stances.get(sid)
    if not st:
        missing.append(f"{a['q']} {a['author']}")
        continue
    if st.get("passage") or sid in have:
        continue
    pa_doc["passages"].append({
        "id": sid, "work": wid, "questions": [a["q"]], "stance": sid,
        "language": a.get("language") or "English", "original": a["quote"], "translation": None,
        "terms": [], "notes": a.get("quote_note", ""), "relevance": {}, "summaryCheck": "",
        "translationBy": None,
        "status": f"quotation checked against the scan text ({a.get('source', '')}), 20 Nov 2026",
        "selection": "chosen by a Claude research agent in the Institutional Books search, 20 Nov 2026",
    })
    st["passage"] = sid
    added += 1

# Translations of the French and German quotations, and the three quoted
# from a period English translation.
tr = json.loads((ROOT / "research" / "passages" / "institutional-translations.json").read_text())
for p in pa_doc["passages"]:
    if "Institutional Books" not in p.get("selection", ""):
        continue
    if p["id"] in tr["english"]:
        p["language"] = "English"
    elif p["id"] in tr["translations"]:
        p["translation"] = tr["translations"][p["id"]]
        p["translationBy"] = "Claude (Opus 5.5), 8 Dec 2026"
        p["status"] = p["status"].split("; machine translation")[0] + "; machine translation"

st_f.write_text(json.dumps(st_doc, ensure_ascii=False, indent=1))
pa_f.write_text(json.dumps(pa_doc, ensure_ascii=False, indent=1))
print(added, "quotations added")
if missing:
    print(len(missing), "accepted additions with no stance:", ", ".join(missing))
