"""Passage check for drafted position keys (research/keys/drafts/Qxx.json).

A second model reads each passage and places it in the corrected list without seeing where the
draft put it. Disagreements show which positions are worded too loosely.

  python3 scripts/passage-check.py dump      writes research/keys/check/prompts/Qxx.txt
  python3 scripts/passage-check.py compare   reads research/keys/check/responses/Qxx.json, prints agreement

The checker sees the question, the broad groups, the positions (claim and reason) and each passage
(author, year, title, speaker, quotation, translation). It does not see the draft's placement or
the searcher's summary of the passage.
"""
import glob
import json
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "research/keys/check"


def load(q):
    draft = json.loads((ROOT / f"research/keys/drafts/{q}.json").read_text())
    search = {p["id"]: p for p in json.loads((ROOT / f"research/keys/search/{q}.json").read_text())["passages"]}
    placed = {s: c["id"] for c in draft["categories"] for s in c["passages"]}
    return draft, search, placed


def prompt(q):
    draft, search, placed = load(q)
    cats = {c["id"]: c for c in draft["categories"]}
    ids = sorted(placed)
    random.Random(q).shuffle(ids)
    lines = [
        "You are placing historical passages in a list of answers to one question.",
        "",
        f"Question: {draft['text']}",
        "",
        "The list has broad groups, each stated as a sentence, and specific answers inside each group. "
        "Each specific answer has a claim and a reason.",
        "",
    ]
    for g in draft["groups"]:
        lines.append(f"Group {g['id']}: {g['label']}")
        for p in g["positions"]:
            lines.append(f"  {p}. {cats[p]['claim']} Reason: {cats[p]['reason']}")
        lines.append("")
    lines += [
        "For each passage below, do two steps.",
        "1. Pick the broad group whose sentence fits the answer and main reason the passage gives. "
        "If no group fits, the group is \"outside\".",
        "2. Within that group, pick the specific answer whose claim and reason the passage states. "
        "If the passage fits the group but none of its specific answers, the position is \"none\".",
        "Judge by the words of the passage and what its speaker argues, not by what you know of the author's other views. "
        "If the passage could go in two answers, pick the better fit and name the other in \"also\".",
        "",
        "Reply with JSON only: {\"placements\": [{\"passage\": \"s01\", \"group\": \"g1\", \"position\": \"p1\", "
        "\"also\": \"\", \"note\": \"one short sentence if the fit is poor or doubtful, else empty\"}, ...]} "
        "with one entry for every passage.",
        "",
        "Passages:",
        "",
    ]
    for s in ids:
        p = search[s]
        head = f"{s}. {p.get('author', '')}, {p.get('title', '')} ({p.get('year', '')})"
        if p.get("speaker") and p["speaker"] != "author":
            head += f"; speaker: {p['speaker']}"
        lines += [head, p["quote"]]
        if p.get("translation"):
            lines.append("Translation: " + p["translation"])
        lines.append("")
    return "\n".join(lines)


qs = sorted(Path(f).stem for f in glob.glob(str(ROOT / "research/keys/drafts/Q*.json")))
if sys.argv[1:] == ["dump"]:
    (OUT / "prompts").mkdir(parents=True, exist_ok=True)
    for q in qs:
        (OUT / "prompts" / f"{q}.txt").write_text(prompt(q))
        print(q, len(prompt(q).split()), "words")
else:
    tot = same = sameg = 0
    for q in qs:
        f = OUT / "responses" / f"{q}.json"
        if not f.exists():
            print(q, "no response")
            continue
        draft, search, placed = load(q)
        grp = {p: g["id"] for g in draft["groups"] for p in g["positions"]}
        claim = {c["id"]: c["claim"] for c in draft["categories"]}
        got = {r["passage"]: r for r in json.loads(f.read_text())["placements"]}
        n = len(placed)
        a = sum(got.get(s, {}).get("position") == p for s, p in placed.items())
        ag = sum(got.get(s, {}).get("group") == grp[p] for s, p in placed.items())
        tot, same, sameg = tot + n, same + a, sameg + ag
        print(f"\n{q}  {draft['text']}\n  same answer {a}/{n}, same group {ag}/{n}")
        for s, p in sorted(placed.items()):
            r = got.get(s)
            if not r or r.get("position") != p:
                x = search[s]
                there = "missing" if not r else f"{r.get('group')}/{r.get('position')}"
                print(f"  {s} {x.get('author')} {x.get('year')}: draft {p} [{claim[p][:60]}] -> checker {there} "
                      f"[{claim.get((r or {}).get('position'), '')[:60]}] {(r or {}).get('note', '')}")
    if tot:
        print(f"\nAll: same answer {same}/{tot} ({same / tot:.0%}), same group {sameg}/{tot} ({sameg / tot:.0%})")
