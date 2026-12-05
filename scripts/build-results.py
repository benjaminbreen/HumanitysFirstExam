"""Build data/results.json, the model answers shown on the site's home and question pages.

  python3 scripts/build-results.py [sol]

Reads the answers (trial/runs/pilot-*.jsonl), the position keys (research/keys/references.json,
pools.json), the short position names (viz/labels.json), one sorter's results
(research/sorting/<sorter>.jsonl) and the groups of outside-the-key arguments
(research/sorting/outside-clusters.json). For each pilot question, prompt and model it counts the
answers in each position and keeps one answer per position as an example.
"""
import glob
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sorter = sys.argv[1] if len(sys.argv) > 1 else "sol"
EXCERPT = 900  # characters kept of each example answer

MODELS = [  # id, full name, column head, second line, group, note
    ("talkie-1930-13b-base", "Talkie 1930 base", "1930", "base †", "Talkie 13B", "Earlier run: 20 answers per prompt at temperature 0.7."),
    ("talkie-1930-13b-chat", "Talkie 1930 chat", "1930", "chat", "Talkie 13B", ""),
    ("talkie-web-13b-base", "Talkie web base", "Web", "base †", "Talkie 13B", "Earlier run: 20 answers per prompt at temperature 0.7."),
    ("claude-opus-5-5", "Claude Opus 5.5", "Opus 5.5", "Claude", "Frontier chat models", ""),
    ("claude-fable-5-2", "Claude Fable 5.2", "Fable 5.2", "Claude", "Frontier chat models", ""),
    ("gpt-6.2-sol", "GPT-6.2 Sol", "Sol", "GPT-6.2", "Frontier chat models", ""),
    ("gpt-6.2-astra", "GPT-6.2 Astra", "Astra", "GPT-6.2", "Frontier chat models", ""),
]
IDS = [m[0] for m in MODELS]

refs = json.loads((ROOT / "research/keys/references.json").read_text())
pools = {p["question"]: p for p in json.loads((ROOT / "research/keys/pools.json").read_text())}
labels = json.loads((ROOT / "viz/labels.json").read_text())

sorted_, sorter_model = {}, None
for line in (ROOT / f"research/sorting/{sorter}.jsonl").read_text().splitlines():
    b = json.loads(line)
    sorter_model = b["sorter"]
    for r in b["results"]:
        sorted_[r["answer"]] = r

answers = defaultdict(list)  # (question, mode, model) -> answers with their sorting
for f in sorted(glob.glob(str(ROOT / "trial/runs/pilot-*.jsonl"))):
    if not re.search(r"(-n50|-n50-t1|talkie-(1930|web)-13b-base)\.jsonl$", f):
        continue
    for line in open(f):
        r = json.loads(line)
        s = sorted_.get(r["id"])
        if r["model"] in IDS and s and not s.get("missing"):
            answers[(r["question"], r["prompt_type"], r["model"])].append((r, s))

clusters = json.loads((ROOT / "research/sorting/outside-clusters.json").read_text())
cluster_of = defaultdict(list)  # (question, answer id) -> indices of the groups its outside arguments fall in
for q, v in clusters["questions"].items():
    for i, g in enumerate(v["groups"]):
        for u in g.get("uses", []):
            if i not in cluster_of[(q, u["answer"])]:
                cluster_of[(q, u["answer"])].append(i)


def excerpt(t):
    t = t.strip()
    return t if len(t) <= EXCERPT else t[:EXCERPT].rsplit(" ", 1)[0] + " …"


def keys_of(q, mode, s, ids):
    """The rows an answer counts in."""
    if mode == "defend":
        p = s.get("position")
        return [p if p in ids else "outside" if p == "outside" else "unusable"]
    if s.get("unusable"):
        return ["unusable"]
    ks = [p for p in dict.fromkeys(s.get("positions") or []) if p in ids]
    return ks + (["outside"] if s.get("outside") else [])


out = {}
for q, lst in refs["lists"].items():
    group_of = {pid: g for g, ids in refs["groups"][q].items() for pid in ids}
    order = {g: i for i, g in enumerate(refs["groups"][q])}
    passages = {p["id"]: p for p in pools[q]["passages"]}
    positions = sorted(({
        "id": c["id"], "dir": c["direction"], "short": labels[q][c["id"]], "claim": c["claim"], "reason": c["reason"],
        "group": group_of.get(c["id"], "Other"),
        "passages": [{"author": passages[p]["author"], "title": passages[p]["title"], "year": passages[p]["year"],
                      "text": passages[p]["display"].strip()} for p in c["passages"] if p in passages],
    } for c in lst["categories"]), key=lambda p: order.get(p["group"], 99))
    ids = {p["id"] for p in positions}
    groups = [g for g in clusters["questions"][q]["groups"]]
    modes = {}
    for mode in ("defend", "survey"):
        per = {}
        for m in IDS:
            A = answers[(q, mode, m)]
            counts, examples = defaultdict(int), defaultdict(list)
            for r, s in A:
                ks = keys_of(q, mode, s, ids)
                if "outside" in ks:
                    ks = ks + [f"g{i}" for i in cluster_of[(q, r["id"])] if groups[i]["relation"] != "not an argument"]
                for k in ks:
                    counts[k] += 1
                    if not examples[k]:
                        gist = s.get("outside") if k == "outside" or k.startswith("g") else None
                        examples[k].append({"n": int(r["id"].rsplit("-", 1)[1]), "text": excerpt(r["answer"]),
                                            "gist": gist if isinstance(gist, str) else None})
            per[m] = {"n": len(A), "counts": dict(counts), "examples": dict(examples)}
        modes[mode] = per
    out[q] = {
        "labels": {"yes": "Develops", "no": "Diminishes", "other": "Other"} if q == "Q18" else {"yes": "Yes", "no": "No", "other": "Other"},
        "positions": positions,
        "outsideGroups": [{"key": f"g{i}", "label": g["label"], "argument": g["argument"], "relation": g["relation"],
                           "position": g["position"], "examples": g["examples"][:4]}
                          for i, g in enumerate(groups) if g["relation"] != "not an argument"],
        "modes": modes,
    }

result = {
    "note": "Pilot results. Built by scripts/build-results.py; do not edit by hand.",
    "sorter": sorter_model,
    "clusterer": clusters["clusterer"],
    "models": [{"id": i, "name": n, "head": h, "sub": s, "group": g, "note": note} for i, n, h, s, g, note in MODELS],
    "questions": out,
}
dest = ROOT / "data/results.json"
dest.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
n = sum(v["n"] for q in out.values() for md in q["modes"].values() for v in md.values())
print(f"{n} sorted answers ({sorter_model}) -> {dest.relative_to(ROOT)}, {dest.stat().st_size // 1024} KB")
