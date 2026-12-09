"""Add the sources Ben accepted on 8 Dec 2026 to the site's data files.

  python3 scripts/add-dec-sources.py

Ben asked for 10–20 more sources by women and by writers outside Europe and
North America, chosen by question. Claude research agents found an online
text for each, saved it to trial/corpus/canon/texts/, and copied one
quotation. The records are in research/canon-candidates/additions-2026-12-08.json.

This script checks every quotation word for word against the saved text,
then adds each source to candidates.json, the download manifest, and
data/works.json, stances.json, passages.json and authors.json, in place
(a full rebuild with build_data.py would undo later hand edits). Running it
again changes nothing. Afterwards run scripts/source-links.py.
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import build_data as B  # noqa: E402

FA = __import__("fetch-authors")

CAND = ROOT / "research/canon-candidates"
DATA = ROOT / "data"
MANIFEST = ROOT / "trial/corpus/canon/manifest.json"
TEXTS = ROOT / "trial/corpus/canon/texts"
DAY, DAY_LONG = "2026-12-08", "8 Dec 2026"
SUGGESTED = f"Claude, at Ben Breen's request, {DAY_LONG}"


def load(p):
    return json.loads(p.read_text())


def dump(p, d):
    p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + ("\n" if p.name == "authors.json" else ""))


def segs(q):
    return [x for x in re.split(r"\s*(?:…|\.\.\.|\[\.\.\.\])\s*", q) if x.strip()]


def mid(a):
    return hashlib.sha1(f"{a['author']}|{a['title']}".lower().encode()).hexdigest()[:10]


recs = [a for a in load(CAND / "additions-2026-12-08.json") if a.get("accept")]

# 1. Every quotation must appear in its saved text.
bad = []
for a in recs:
    hay = B.norm((ROOT / a["text_file"]).read_text(errors="replace"))
    if not all(B.norm(s) in hay for s in segs(a["quote"])):
        bad.append(a["author"])
if bad:
    sys.exit("quotation not found verbatim in the saved text: " + ", ".join(bad))

# 2. Candidates list and download manifest (the research records).
cands, manifest = load(CAND / "candidates.json"), load(MANIFEST)
have_c = {(c["q"], c["author"], c["title"]) for c in cands}
have_m = {m["id"] for m in manifest}
for a in recs:
    if (a["q"], a["author"], a["title"]) not in have_c:
        cands.append({
            "q": a["q"], "author": a["author"], "title": a["title"],
            "original_title": a.get("original_title", ""), "year": a["year"], "language": a["language"],
            "earlier": False, "argument": a["argument"], "side": a["side"], "where": a.get("where", ""),
            "text_url": a["text_url"], "translation": a.get("text_url_en") or "", "wikidata": a.get("work_wikidata", ""),
            "kind": a["kind"], "confidence": a.get("confidence", "high"),
            "checked": f"Quotation checked word for word against the downloaded text ({a['link_note']})",
            "link": "ok", "selected_on": DAY, "suggested_by": SUGGESTED,
        })
    i = mid(a)
    # A passage from another edition of a work already in the canon is saved
    # under its own id ("text_id") and listed as an extra edition of the work.
    main_id, main_role = (a["text_id"], "edition") if a.get("text_id") else (i, None)
    for tid, role, f, url, lang in [(main_id, main_role, a["text_file"], a["text_url"], a["language"]),
                                    (i + "-en", "translation", a.get("text_file_en"), a.get("text_url_en"), "English")]:
        if not f or tid in have_m:
            continue
        rec = {"id": tid, "author": a["author"], "title": a["title"], "original_title": a.get("original_title", ""),
               "year": a["year"], "language": lang, "text_url": url, "questions": [a["q"]], "status": "ok",
               "method": "agent-download", "chars": len((ROOT / f).read_text(errors="replace")),
               "file": str(Path(f).relative_to("trial/corpus"))}
        if role:
            rec.update(role=role, of=i, link_note=a.get("link_note_en") or url)
        manifest.append(rec)
dump(CAND / "candidates.json", cands)
dump(MANIFEST, manifest)

# 3. Site data: works, stances, passages.
wd, sd, pd = load(DATA / "works.json"), load(DATA / "stances.json"), load(DATA / "passages.json")
works = wd["works"]
by_key = {(w["author"], w["title"]): w for w in works}
ids = {w["id"] for w in works}
stance_ids = {s["id"] for s in sd["stances"]}
passage_ids = {p["id"] for p in pd["passages"]}
new_works = []
for a in recs:
    w = by_key.get((a["author"], a["title"]))
    if not w:
        cjk = a["language"].endswith(("Chinese", "Japanese"))
        who = a["author"].split()[0] if cjk else B.surname(a["author"])
        base = f"{B.ascii_slug(who)}-{B.ascii_slug(B.title_word(a['title']))}"
        wid, n = base, 2
        while wid in ids:
            wid, n = f"{base}-{n}", n + 1
        ids.add(wid)
        i = mid(a)
        texts = [{"id": i, "role": "main", "language": a["language"], "status": "ok", "file": f"canon/texts/{i}.txt"}]
        if a.get("text_file_en"):
            texts.append({"id": i + "-en", "role": "translation", "language": "English", "status": "ok",
                          "file": f"canon/texts/{i}-en.txt"})
        if a["language"] == "English":
            tr = {"kind": "english"}
        elif a.get("text_url_en"):
            tr = {"kind": "period", "note": a.get("link_note_en", ""), "url": a["text_url_en"]}
        else:
            tr = {"kind": "none", "note": a.get("translation_note", "")}
        w = {
            "id": wid, "author": a["author"], "authorShort": a["author"] if cjk else B.surname(a["author"]),
            "title": a["title"], "originalTitle": a.get("original_title") or None, "otherTitles": [],
            "year": a["year"], "earlier": False, "language": a["language"], "kind": a["kind"],
            "wikidata": a.get("work_wikidata") or None, "textUrl": a["text_url"], "text": "full",
            "translation": tr, "questions": [], "texts": texts,
            "selectedBy": "Ben Breen", "selectedOn": DAY, "suggestedBy": SUGGESTED,
        }
        works.append(w)
        by_key[(a["author"], a["title"])] = w
        new_works.append(w)
    if a.get("text_id") and a["text_id"] not in {t["id"] for t in w["texts"]}:
        w["texts"].append({"id": a["text_id"], "role": "edition", "language": a["language"], "status": "ok",
                           "file": str(Path(a["text_file"]).relative_to("trial/corpus"))})
    if a["q"] not in w["questions"]:
        w["questions"] = sorted(w["questions"] + [a["q"]])
    sid = f"{a['q'].lower()}-{w['id']}"
    old = next((s for s in sd["stances"] if s["id"] == sid), None)
    if old and not old.get("passage") and sid not in passage_ids:
        old["passage"] = sid  # a stance that had no quotation gets this one
    if sid not in stance_ids:
        key, label, gloss = B.side_group(a["side"])
        sd["stances"].append({
            "id": sid, "question": a["q"], "work": w["id"], "side": key, "sideLabel": label,
            "sideGloss": gloss,"argument": a["argument"], "where": a.get("where") or None,
            "confidence": a.get("confidence", "high"),
            "checked": f"Quotation checked word for word against the downloaded text ({a['link_note']})",
            "status": "unverified", "passage": sid,
        })
        stance_ids.add(sid)
    if sid not in passage_ids:
        p = {
            "id": sid, "work": w["id"], "questions": [a["q"]], "stance": sid,
            "language": a["language"], "original": a["quote"], "translation": a.get("translation") or None,
            "terms": [], "notes": a.get("quote_note", ""), "relevance": {}, "summaryCheck": "",
            "translationBy": f"Claude (Opus 5.5), {DAY_LONG}" if a.get("translation") else None,
            "status": f"quotation checked against the downloaded text, {DAY_LONG}"
                      + ("; machine translation" if a.get("translation") else ""),
            "selection": f"chosen by a Claude research agent, {DAY_LONG}",
        }
        if a.get("corrected"):
            p["corrected"], p["correction"] = a["corrected"], "Claude, from the source text"
        pd["passages"].append(p)
        passage_ids.add(sid)
dump(DATA / "works.json", wd)
dump(DATA / "stances.json", sd)
dump(DATA / "passages.json", pd)

# 4. Authors: look up only the new author strings (a full fetch-authors run
# would also pick up unrelated changes on Wikipedia).
ad = load(DATA / "authors.json")
people = {p["id"]: p for p in ad["people"]}
todo = {a["author"]: a["author_wikipedia"] for a in recs if a["author"] not in ad["byAuthor"]}
if todo:
    pages = FA.summaries(sorted(set(todo.values())))
    facts = FA.wikidata({p["wikibase_item"] for p in pages.values() if p and p.get("wikibase_item")})
    for author, title in todo.items():
        p = pages.get(title)
        q = p and p.get("wikibase_item")
        f = facts.get(q, {}) if q else {}
        if not (p and f.get("human")):
            print("no Wikipedia person for", author, title)
            key = "x-" + FA.slug(author)
            people.setdefault(key, {"id": key, "name": author, "wikidata": None, "description": None,
                                    "url": None, "image": None, "born": None, "died": None})
        else:
            key = q
            thumb = p.get("thumbnail") or (FA.commons_thumb(f["image"]) if f.get("image") else None)
            people.setdefault(key, {"id": key, "name": p["title"], "wikidata": q, "description": p.get("description"),
                                    "url": p["url"], "image": thumb, "born": f.get("born"), "died": f.get("died")})
            if not thumb:
                print("no portrait for", author)
        ad["byAuthor"][author] = key
    ad["people"] = sorted(people.values(), key=lambda r: r["name"])
    dump(DATA / "authors.json", ad)

print(len(recs), "sources;", len(new_works), "new works")
