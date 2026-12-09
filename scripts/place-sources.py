"""Place passages added to the source list into existing key positions.

  python3 scripts/place-sources.py [sorter-output.json ...]

Each sorter output (written by Opus 5.5 at Medium effort) maps a question and a stance id to
{"place": position id, group id, "outside" or "none", "excerpt": "...", "note": "..."}.
This script checks that every excerpt is an exact substring of the passage text the sorter saw,
writes research/keys/source-placements.json, rebuilds data/results.json (which lists placed
passages after a position's other passages), then writes each placed passage's excerpt into
data/excerpts.json at its index in the position, for the "Answer it yourself" hover cards.
With no arguments it only rebuilds from the existing placements file.

Placements into a position or a group go on the site; a group's passages are those whose reason
none of its positions gives. Outside and none are kept in the file as a record. Placing passages changes no position and no model answer's sorting.
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLACED = ROOT / "research/keys/source-placements.json"
works = {w["id"]: w for w in json.loads((ROOT / "data/works.json").read_text())["works"]}
passages = {p["id"]: p for p in json.loads((ROOT / "data/passages.json").read_text())["passages"]}
stances = {s["id"]: s for s in json.loads((ROOT / "data/stances.json").read_text())["stances"]}


def text_of(sid):
    w, p = works[stances[sid]["work"]], passages[sid]
    return ((p.get("translation") if w["language"] != "English" else None) or p.get("corrected") or p["original"]).strip()


if len(sys.argv) > 1:
    rows, bad = [], []
    for f in sys.argv[1:]:
        for q, items in json.loads(Path(f).read_text()).items():
            for sid, r in items.items():
                assert stances[sid]["question"] == q, (q, sid)
                ex = r.get("excerpt", "").strip()
                if ex and ex not in text_of(sid):
                    bad.append(sid)
                rows.append({"question": q, "stance": sid, "position": r["place"], "excerpt": ex, "note": r.get("note", "")})
    if bad:
        sys.exit("excerpt not found verbatim: " + ", ".join(bad))
    rows.sort(key=lambda r: (r["question"], r["stance"]))
    PLACED.write_text(json.dumps({
        "note": "Passages added to the source list on 8 December 2026, placed into existing positions by "
                "Claude Opus 5.5 (Medium effort) given only the question, the key and the passages. "
                "Built by scripts/place-sources.py.",
        "placements": rows}, ensure_ascii=False, indent=1) + "\n")

subprocess.run([sys.executable, str(ROOT / "scripts/build-results.py"), "opus"], check=True)

results = json.loads((ROOT / "data/results.json").read_text())["questions"]
excerpts = json.loads((ROOT / "data/excerpts.json").read_text())
rows = json.loads(PLACED.read_text())["placements"]
n = 0
for r in rows:
    qr = results.get(r["question"], {})
    pos = next((p for p in qr.get("positions", []) + qr.get("groups", []) if p["id"] == r["position"]), None)
    if not pos or not r["excerpt"]:
        continue
    w = works[stances[r["stance"]]["work"]]
    # The last match: placed passages come after a position's other passages, which may include
    # an earlier passage from the same work.
    i = max(i for i, x in enumerate(pos["passages"]) if x["author"] == w["author"] and x["title"] == w["title"])
    lst = excerpts.setdefault(r["question"], {}).setdefault(r["position"], [])
    lst.extend([""] * (i + 1 - len(lst)))
    lst[i] = r["excerpt"]
    n += 1
(ROOT / "data/excerpts.json").write_text(json.dumps(excerpts, ensure_ascii=False, indent=1))
print(f"{n} placed in a position or group; {sum(1 for r in rows if r['position'] in ('outside', 'none'))} outside or none")
