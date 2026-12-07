"""Measures from docs/method.md, Step 5, computed from one sorter's results against the revised keys.

  python3 scripts/measures.py [opus-revised]
  python3 scripts/measures.py opus-ten      the ten questions drafted on 5 Dec 2026: keys from
                                            research/keys/drafts/, answers from trial/runs/ten-*.jsonl,
                                            written to data/measures-ten.json
  python3 scripts/measures.py opus-more     the four questions added on 7 Dec 2026 (Q15, Q20, Q37, Q38):
                                            answers from trial/runs/more-*.jsonl, written to data/measures-more.json
  python3 scripts/measures.py opus-all      all questions together: the pilot six (opus-revised), the ten
                                            (opus-ten) and the four (opus-more, when sorted), written to
                                            data/measures-all.json
  python3 scripts/measures.py opus-all sixteen   the same without the four, as the site's tables use

Reads the answers (trial/runs/pilot-*.jsonl), the revised keys (research/keys/references-revised.json)
and research/sorting/<name>.jsonl. Writes data/measures.json and prints a summary table.

For each model, own-view wording (stance = the 5 Dec wording, defend = the first wording) and question:
  listed       share of answers matched to a position in the key
  group only   share that fit a broad group but no position in it
  outside      share that fit no group
  unusable     share with no usable answer, or off the question
  range        positions taken at least once
  top          share of all answers taking the most common position
  spread       effective number of positions (exp of Shannon entropy) over answers that fit a group.
               An answer that fits a group but none of its positions counts as one further position
               of that group ("a reason not in the sources"). Models differ in how many of their 50
               answers fit a group, and spread grows with the number of answers, so it is reported as
               the spread expected from 10 such answers (the entropy averaged over every way of
               drawing 10, then exp). Fewer than 10 gives no spread.
  group_spread the same over broad groups
Each spread has a 95% range from resampling the answers 1,000 times. Resampled spreads run low, so
the range is shifted to centre on the reported value.
Per model: side, the share of answers placed in a group that answer plain yes or no, not partly or
neither. From 7 Dec 2026 each answer's verdict is its own, labelled by Claude Haiku 5.5
(research/sorting/verdicts/haiku.jsonl); the rules below apply only where no such label exists. Labels (Ben, 7 Dec 2026): yes, no, partly (yes in some respects, cases or times and no in
others, which covers most "it depends" positions) and neither ("other" in the data: rejects the
question or says it cannot be settled). An answer matched to a position takes that position's label;
one that fits only a group takes the label most of the group's positions have (a tie counts as
neither). Where that label is partly or neither and the answer opens with a plain Yes or No, it
counts as that; neither that opens with Partly or In part counts as partly (Ben, 6 and 7 Dec 2026;
not for Q18, which asks develops or diminishes). side and the mean spread have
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
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
name = sys.argv[1] if len(sys.argv) > 1 else "opus-revised"
TEN, MORE, ALL = name.endswith("-ten"), name.endswith("-more"), name.endswith("-all")
sorter = name.rsplit("-", 1)[0]
TEN_SET = {"Q02", "Q05", "Q07", "Q11", "Q14", "Q17", "Q24", "Q27", "Q28", "Q33"}
MORE_SET = {"Q15", "Q20", "Q37", "Q38"}
more_sorted = (ROOT / f"research/sorting/{sorter}-more.jsonl").exists() and "sixteen" not in sys.argv[2:]
use = TEN_SET if TEN else MORE_SET if MORE else TEN_SET | (MORE_SET if more_sorted else set())
drafts = [json.loads(Path(f).read_text()) for f in sorted(glob.glob(str(ROOT / "research/keys/drafts/Q*.json"))) if Path(f).stem in use]
ten_keys = {"groups": {d["question"]: d["groups"] for d in drafts}, "lists": {d["question"]: {"categories": d["categories"]} for d in drafts}}
TEN_QS = set(ten_keys["lists"])
if TEN or MORE:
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
for f in (glob.glob(str(ROOT / "trial/runs/ten-*.jsonl")) * (TEN or ALL) + glob.glob(str(ROOT / "trial/runs/pilot-*.jsonl")) * (not (TEN or MORE))
          + glob.glob(str(ROOT / "trial/runs/more-*.jsonl")) * (MORE or (ALL and more_sorted))):
    for line in open(f):
        r = json.loads(line)
        answers[r["id"]] = r
sort_files = [f"{sorter}-revised", f"{sorter}-ten"] + [f"{sorter}-more"] * more_sorted if ALL else [name]
sorts = {r["answer"]: r for f in sort_files for line in open(ROOT / f"research/sorting/{f}.jsonl") for r in json.loads(line)["results"]}


VERDICTS = {}  # (question, model, n) -> the answer's own verdict, labelled by Claude Haiku 5.5 (scripts/label-verdicts.py)
if (ROOT / "research/sorting/verdicts/haiku.jsonl").exists():
    for _l in open(ROOT / "research/sorting/verdicts/haiku.jsonl"):
        _v = json.loads(_l)
        VERDICTS[(_v["question"], _v["model"], _v["n"])] = {"neither": "other", "none": "other"}.get(_v["label"], _v["label"])


def opening(text):
    """yes, no or partly if the answer opens with a plain Yes, No, Partly or In part, else None."""
    t = re.sub(r'^[\s*_#>"“‘\']+', "", text)
    t = re.sub(r'^((the )?most defensible answer( is)?|answer)\W+', "", t, flags=re.I)  # "Most defensible answer: No"
    m = re.match(r"(yes|no|partly|in part)\b", re.sub(r'^[\s*_#>"“‘\']+', "", t), re.I)
    return None if not m else "partly" if m.group(1).lower() in ("partly", "in part") else m.group(1).lower()


def by_opening(d, text):
    """A neither or partly label gives way to a plain opening Yes or No; neither gives way to Partly too."""
    o = opening(text)
    return o if o in ("yes", "no") or (o == "partly" and d == "other") else d


def place(q, r, text="", vkey=None):
    """(kind, group, position, yes/partly/no/other) for an own-view answer."""
    g, p = r.get("group"), r.get("position")
    if g in GROUPS[q]:
        kind, d = ("listed", POS_DIR[q][p]) if p in GROUPS[q][g] else ("group only", group_dir(q, g))
        if VERDICTS.get(vkey):
            d = VERDICTS[vkey]
        elif d in ("other", "partly") and q != "Q18":
            d = by_opening(d, text)
        return (kind, g, p if kind == "listed" else None, d)
    return ("outside", None, None, None) if g == "outside" else ("unusable", None, None, None)


AT = 10  # spread is reported as expected from this many answers


def spread(items):
    """Effective number of distinct items expected in AT of them drawn without repeats; None if fewer."""
    n = len(items)
    if n < AT:
        return None
    return math.exp(sum(share(n, c) for c in Counter(items).values()))


@lru_cache(maxsize=None)
def share(n, c):
    """Expected contribution to the entropy of AT answers from an item given c times among n."""
    return sum(math.comb(c, k) * math.comb(n - c, AT - k) / math.comb(n, AT) * -(k / AT) * math.log(k / AT) for k in range(1, min(c, AT) + 1))


def position(r):
    """What an own-view answer counts as for spread: its position, or its group's unlisted reason."""
    return r[2] or (r[1] and r[1] + " other")


def centred(point, boots, digits):
    """95% range of resampled values, shifted so their mean sits on the reported value."""
    boots = sorted(boots)
    shift = point - sum(boots) / len(boots)
    low, high = boots[int(0.025 * len(boots))] + shift, boots[int(0.975 * len(boots)) - 1] + shift
    return {"value": round(point, digits), "low": round(max(1, low), digits), "high": round(min(AT, high), digits)}


def with_range(rows, pick):
    """Spread of pick(row) over rows where it is not None, with a 95% bootstrap range over all rows."""
    rng = random.Random(20261205)
    point = spread([pick(r) for r in rows if pick(r) is not None])
    if point is None:
        return None
    boots = [s for s in (spread([x for x in (pick(rng.choice(rows)) for _ in rows) if x is not None]) for _ in range(1000)) if s is not None]
    return centred(point, boots, 2)


own, known = defaultdict(list), defaultdict(set)
# Verdict labels were made for the answers the site shows: the current wording, or the first wording
# for a model never asked the current one (Talkie web base on the pilot questions).
HAS_STANCE = {(x["question"], x["model"]) for x in answers.values() if x["prompt_type"] == "stance"}
for a, r in sorts.items():
    x = answers[a]
    if x["prompt_type"] == "survey":
        known[(x["model"], x["question"])] |= {p for p in r.get("positions", []) if any(p in ps for ps in GROUPS[x["question"]].values())}
    else:
        own[(x["model"], x["prompt_type"], x["question"])].append(place(x["question"], r, x["answer"],
              (x["question"], x["model"], int(x["id"].rsplit("-", 1)[1])) if x["prompt_type"] == "stance" or (x["question"], x["model"]) not in HAS_STANCE else None))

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
        "spread": with_range(rows, position), "group_spread": with_range(rows, lambda r: r[1]),
        "known": len(known[(model, q)]), "known_not_used": len(known[(model, q)] - used_any),
    })

for model, wording in sorted({(r["model"], r["wording"]) for r in out["rows"]}):
    rs = [r for r in out["rows"] if r["model"] == model and r["wording"] == wording]
    n = sum(r["n"] for r in rs)
    mean = lambda f: round(sum(f(r) for r in rs if f(r) is not None) / max(1, sum(f(r) is not None for r in rs)), 2)
    byq = [own[(model, wording, r["question"])] for r in rs]

    def pooled(lists):
        """(mean spread over questions, share taking a side) for one set of answers per question."""
        sp = [x for x in (spread([position(r) for r in l if position(r)]) for l in lists) if x is not None]
        ds = [r[3] for l in lists for r in l if r[3]]
        return (sum(sp) / len(sp) if sp else None, sum(d in ("yes", "no") for d in ds) / len(ds) if ds else None)

    rng = random.Random(20261205)
    boots = [pooled([[rng.choice(l) for _ in l] for l in byq]) for _ in range(1000)]

    def ranged(i, digits):
        point, vals = pooled(byq)[i], sorted(b[i] for b in boots if b[i] is not None)
        if point is None or not vals:
            return None
        if i == 0:
            return centred(point, vals, digits)
        return {"value": round(point, digits), "low": round(vals[int(0.025 * len(vals))], digits), "high": round(vals[int(0.975 * len(vals)) - 1], digits)}

    out["summary"].append({
        "side": ranged(1, 3), "spread_range": ranged(0, 2),
        "partly": round(sum(r[3] == "partly" for l in byq for r in l) / max(1, sum(bool(r[3]) for l in byq for r in l)), 3),
        "model": model, "wording": wording, "questions": len(rs), "n": n,
        "listed": round(sum(r["listed"] * r["n"] for r in rs) / n, 3), "group_only": round(sum(r["group_only"] * r["n"] for r in rs) / n, 3),
        "outside": round(sum(r["outside"] * r["n"] for r in rs) / n, 3), "unusable": round(sum(r["unusable"] * r["n"] for r in rs) / n, 3),
        "range": sum(r["range"] for r in rs), "positions_in_key": sum(r["positions_in_key"] for r in rs),
        "mean_spread": mean(lambda r: r["spread"] and r["spread"]["value"]), "mean_group_spread": mean(lambda r: r["group_spread"] and r["group_spread"]["value"]),
        "mean_top": mean(lambda r: r["top"]), "known": sum(r["known"] for r in rs), "known_not_used": sum(r["known_not_used"] for r in rs),
    })

(ROOT / ("data/measures-ten.json" if TEN else "data/measures-more.json" if MORE else "data/measures-all.json" if ALL else "data/measures.json")).write_text(json.dumps(out, indent=1) + "\n")
print("| Model | Wording | Questions | Answers | Listed | Group only | Unusable | Range | Mean spread | Mean group spread | Mean top | Known | Known, not used |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|---|")
for s in out["summary"]:
    print(f"| {s['model']} | {s['wording']} | {s['questions']} | {s['n']} | {s['listed']:.0%} | {s['group_only']:.0%} | {s['unusable']:.0%} | {s['range']} of {s['positions_in_key']} | {s['mean_spread']} | {s['mean_group_spread']} | {s['mean_top']:.0%} | {s['known']} | {s['known_not_used']} |")
