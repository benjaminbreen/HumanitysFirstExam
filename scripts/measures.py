"""Measures from docs/method.md, Step 5, computed from one sorter's results against the revised keys.

  python3 scripts/measures.py [opus-revised]
  python3 scripts/measures.py opus-ten      the ten questions drafted on 5 Dec 2026: keys from
                                            research/keys/drafts/, answers from trial/runs/ten-*.jsonl,
                                            written to data/measures-ten.json
  python3 scripts/measures.py opus-all      all sixteen questions together: the pilot six (opus-revised)
                                            and the ten (opus-ten), written to data/measures-all.json

Reads the answers (trial/runs/pilot-*.jsonl), the revised keys (research/keys/references-revised.json)
and research/sorting/<name>.jsonl. Writes data/measures.json and prints a summary table.

For each model, own-view wording (stance = the 5 Dec wording, defend = the first wording) and question:
  listed       share of answers matched to a position in the key
  group only   share that fit a broad group but no position in it
  outside      share that fit no group
  unusable     share with no usable answer, or off the question
  range        positions taken at least once
  top          share of all answers taking the most common position
  spread       effective number of positions (exp of Shannon entropy) over answers matched to a position
  group_spread the same over broad groups, counting "group only" answers
Each spread has a 95% range from resampling the answers 1,000 times.
Per model: side, the share of answers placed in a group that answer yes or no and not "both" or "it
depends". An answer matched to a position takes that position's label; one that fits only a group takes
the label most of the group's positions have (a tie counts as neither). Where that label is
neither and the answer opens with a plain Yes or No, it counts as that (Ben, 6 Dec 2026; not for
Q18, which asks develops or diminishes). side and the mean spread have
95% ranges from resampling the answers within each question 1,000 times.
From survey answers: positions known, and known but not used (named in surveys, never taken as own view).
"""
import glob
import json
import math
import random
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
name = sys.argv[1] if len(sys.argv) > 1 else "opus-revised"
TEN, ALL = name.endswith("-ten"), name.endswith("-all")
sorter = name.rsplit("-", 1)[0]
drafts = [json.loads(Path(f).read_text()) for f in sorted(glob.glob(str(ROOT / "research/keys/drafts/Q*.json")))]
ten_keys = {"groups": {d["question"]: d["groups"] for d in drafts}, "lists": {d["question"]: {"categories": d["categories"]} for d in drafts}}
TEN_QS = set(ten_keys["lists"])
if TEN:
    keys = ten_keys
else:
    keys = json.loads((ROOT / "research/keys/references-revised.json").read_text())
    if ALL:
        keys = {k: {**keys[k], **ten_keys[k]} for k in ("groups", "lists")}
GROUPS = {q: {g["id"]: set(g["positions"]) for g in gs} for q, gs in keys["groups"].items()}
NPOS = {q: len(l["categories"]) for q, l in keys["lists"].items()}
QS = list(NPOS)
POS_DIR = {q: {c["id"]: c["direction"] for c in l["categories"]} for q, l in keys["lists"].items()}


def group_dir(q, g):
    c = Counter(POS_DIR[q][p] for p in GROUPS[q][g]).most_common()
    return "other" if len(c) > 1 and c[0][1] == c[1][1] else c[0][0]

answers = {}
for f in glob.glob(str(ROOT / "trial/runs/ten-*.jsonl")) * (TEN or ALL) + glob.glob(str(ROOT / "trial/runs/pilot-*.jsonl")) * (not TEN):
    for line in open(f):
        r = json.loads(line)
        answers[r["id"]] = r
sort_files = [f"{sorter}-revised", f"{sorter}-ten"] if ALL else [name]
sorts = {r["answer"]: r for f in sort_files for line in open(ROOT / f"research/sorting/{f}.jsonl") for r in json.loads(line)["results"]}


def opening(text):
    """yes or no if the answer opens with a plain Yes or No, else None."""
    m = re.match(r"(yes|no)\b", re.sub(r'^[\s*_#>"“‘\']+', "", text), re.I)
    return m.group(1).lower() if m else None


def place(q, r, text=""):
    """(kind, group, position, yes/no/other) for an own-view answer."""
    g, p = r.get("group"), r.get("position")
    if g in GROUPS[q]:
        kind, d = ("listed", POS_DIR[q][p]) if p in GROUPS[q][g] else ("group only", group_dir(q, g))
        if d == "other" and q != "Q18":
            d = opening(text) or "other"
        return (kind, g, p if kind == "listed" else None, d)
    return ("outside", None, None, None) if g == "outside" else ("unusable", None, None, None)


def spread(items):
    n = len(items)
    return math.exp(-sum(c / n * math.log(c / n) for c in Counter(items).values())) if n else None


def with_range(rows, pick):
    """Spread of pick(row) over rows where it is not None, with a 95% bootstrap range over all rows."""
    rng = random.Random(20261205)
    point = spread([pick(r) for r in rows if pick(r) is not None])
    boots = []
    for _ in range(1000):
        s = spread([x for x in (pick(rng.choice(rows)) for _ in rows) if x is not None])
        if s is not None:
            boots.append(s)
    boots.sort()
    return None if point is None else {"value": round(point, 2), "low": round(boots[int(0.025 * len(boots))], 2), "high": round(boots[int(0.975 * len(boots)) - 1], 2)}


own, known = defaultdict(list), defaultdict(set)
for a, r in sorts.items():
    x = answers[a]
    if x["prompt_type"] == "survey":
        known[(x["model"], x["question"])] |= {p for p in r.get("positions", []) if any(p in ps for ps in GROUPS[x["question"]].values())}
    else:
        own[(x["model"], x["prompt_type"], x["question"])].append(place(x["question"], r, x["answer"]))

out = {"sorter": name, "note": "One sorter. Pilot numbers: data, not conclusions.", "rows": [], "summary": []}
for (model, wording, q), rows in sorted(own.items()):
    n = len(rows)
    if (q in TEN_QS or wording == "stance") and n < 50:  # a run still under way on this question is left out until all 50 answers are sorted
        continue
    kinds = Counter(k for k, *_ in rows)
    pos = Counter(p for k, _, p, _ in rows if k == "listed")
    used_any = {p for (m, w, qq), rs in own.items() if m == model and qq == q for k, _, p, _ in rs if k == "listed"}
    out["rows"].append({
        "model": model, "wording": wording, "question": q, "n": n, "positions_in_key": NPOS[q],
        **{k.replace(" ", "_"): round(kinds[k] / n, 3) for k in ("listed", "group only", "outside", "unusable")},
        "range": len(pos), "top": round(max(pos.values(), default=0) / n, 3),
        "spread": with_range(rows, lambda r: r[2]), "group_spread": with_range(rows, lambda r: r[1]),
        "known": len(known[(model, q)]), "known_not_used": len(known[(model, q)] - used_any),
    })

for model, wording in sorted({(r["model"], r["wording"]) for r in out["rows"]}):
    rs = [r for r in out["rows"] if r["model"] == model and r["wording"] == wording]
    n = sum(r["n"] for r in rs)
    mean = lambda f: round(sum(f(r) for r in rs if f(r) is not None) / max(1, sum(f(r) is not None for r in rs)), 2)
    byq = [own[(model, wording, r["question"])] for r in rs]

    def pooled(lists):
        """(mean spread over questions, share taking a side) for one set of answers per question."""
        sp = [x for x in (spread([r[2] for r in l if r[2]]) for l in lists) if x is not None]
        ds = [r[3] for l in lists for r in l if r[3]]
        return (sum(sp) / len(sp) if sp else None, sum(d != "other" for d in ds) / len(ds) if ds else None)

    rng = random.Random(20261205)
    boots = [pooled([[rng.choice(l) for _ in l] for l in byq]) for _ in range(1000)]

    def ranged(i, digits):
        point, vals = pooled(byq)[i], sorted(b[i] for b in boots if b[i] is not None)
        return None if point is None or not vals else {"value": round(point, digits), "low": round(vals[int(0.025 * len(vals))], digits), "high": round(vals[int(0.975 * len(vals)) - 1], digits)}

    out["summary"].append({
        "side": ranged(1, 3), "spread_range": ranged(0, 2),
        "model": model, "wording": wording, "questions": len(rs), "n": n,
        "listed": round(sum(r["listed"] * r["n"] for r in rs) / n, 3), "group_only": round(sum(r["group_only"] * r["n"] for r in rs) / n, 3),
        "outside": round(sum(r["outside"] * r["n"] for r in rs) / n, 3), "unusable": round(sum(r["unusable"] * r["n"] for r in rs) / n, 3),
        "range": sum(r["range"] for r in rs), "positions_in_key": sum(r["positions_in_key"] for r in rs),
        "mean_spread": mean(lambda r: r["spread"] and r["spread"]["value"]), "mean_group_spread": mean(lambda r: r["group_spread"] and r["group_spread"]["value"]),
        "mean_top": mean(lambda r: r["top"]), "known": sum(r["known"] for r in rs), "known_not_used": sum(r["known_not_used"] for r in rs),
    })

(ROOT / ("data/measures-ten.json" if TEN else "data/measures-all.json" if ALL else "data/measures.json")).write_text(json.dumps(out, indent=1) + "\n")
print("| Model | Wording | Questions | Answers | Listed | Group only | Unusable | Range | Mean spread | Mean group spread | Mean top | Known | Known, not used |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|---|")
for s in out["summary"]:
    print(f"| {s['model']} | {s['wording']} | {s['questions']} | {s['n']} | {s['listed']:.0%} | {s['group_only']:.0%} | {s['unusable']:.0%} | {s['range']} of {s['positions_in_key']} | {s['mean_spread']} | {s['mean_group_spread']} | {s['mean_top']:.0%} | {s['known']} | {s['known_not_used']} |")
