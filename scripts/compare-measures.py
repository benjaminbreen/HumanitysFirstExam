"""Candidate y-axis measures for the release-date chart, for both sorters, side by side.

  python3 scripts/compare-measures.py

Reads the answers (trial/runs/pilot-*.jsonl), the revised keys, both sorters' results
(research/sorting/{sol,opus}-revised.jsonl) and release dates (data/models.json). Own-view answers
are the current wording ("stance"). Prints one table per measure and a summary of which measures
move with release date under both sorters. Writes nothing.

Measures, per model, averaged over the six questions unless noted:
  spread          effective number of positions (answers matched to a position)
  group spread    effective number of broad groups (answers placed in a group)
  same twice      chance two answers to the same question take the same position
  same group 2x   chance two answers to the same question fall in the same broad group
  top position    share of all answers taking the model's most common position
  top group       share of all answers falling in the model's most common group
  taken           positions taken at least once, summed over questions
  known           positions named at least once in survey answers, summed over questions
  taken/known     taken divided by known
  outside key     share of answers with no position in the key (pooled)
  takes a side    share of answers placed in a group whose answer is yes or no, not "both" or
                  "it depends" (pooled). A position's own label is used when the answer has one.
Each share has a 95% range from resampling answers within each question 1,000 times.
"""
import glob
import json
import math
import random
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
keys = json.loads((ROOT / "research/keys/references-revised.json").read_text())
QS = list(keys["lists"])
POS_DIR = {q: {c["id"]: c["direction"] for c in keys["lists"][q]["categories"]} for q in QS}
GROUPS = {q: {g["id"]: g["positions"] for g in keys["groups"][q]} for q in QS}


def group_dir(q, g):
    """yes, no or other for a group: the direction most of its positions have; a tie counts as other."""
    c = Counter(POS_DIR[q][p] for p in GROUPS[q][g]).most_common()
    return "other" if len(c) > 1 and c[0][1] == c[1][1] else c[0][0]


models = {m["id"]: m for m in json.loads((ROOT / "data/models.json").read_text())["models"]}
dated = sorted((m for m in models.values() if m.get("released")), key=lambda m: m["released"])
SHOW = [m["id"] for m in dated] + ["talkie-1930-13b-chat"]

answers = {}
for f in glob.glob(str(ROOT / "trial/runs/pilot-*.jsonl")):
    for line in open(f):
        r = json.loads(line)
        answers[r["id"]] = r


def load(name):
    own, known = defaultdict(list), defaultdict(set)
    for line in open(ROOT / f"research/sorting/{name}.jsonl"):
        for r in json.loads(line)["results"]:
            a = answers.get(r["answer"])
            if not a or a["model"] not in SHOW:
                continue
            q = a["question"]
            if a["prompt_type"] == "survey":
                known[(a["model"], q)] |= {p for p in r.get("positions") or [] if p in POS_DIR[q]}
            elif a["prompt_type"] == "stance":
                g, p = r.get("group"), r.get("position")
                if g in GROUPS[q]:
                    listed = p in GROUPS[q][g]
                    own[(a["model"], q)].append((g, p if listed else None, POS_DIR[q][p] if listed else group_dir(q, g)))
                else:
                    own[(a["model"], q)].append(("outside" if g == "outside" else None, None, None))
    return own, known


def eff(items):
    n = len(items)
    return math.exp(-sum(c / n * math.log(c / n) for c in Counter(items).values())) if n else None


def twice(items):
    n = len(items)
    return sum(c * (c - 1) for c in Counter(items).values()) / (n * (n - 1)) if n > 1 else None


def mean(xs):
    xs = [x for x in xs if x is not None]
    return sum(xs) / len(xs) if xs else None


def measures(byq, known):
    """byq: question -> list of (group, position, direction). Returns the measures for one model."""
    pos = {q: [p for _, p, _ in rs if p] for q, rs in byq.items()}
    grp = {q: [g for g, _, _ in rs if g in GROUPS[q]] for q, rs in byq.items()}
    n = sum(len(rs) for rs in byq.values())
    sided = [d for rs in byq.values() for _, _, d in rs if d]
    taken = sum(len(set(pos[q])) for q in byq)
    out = {
        "spread": mean(eff(pos[q]) for q in byq),
        "group spread": mean(eff(grp[q]) for q in byq),
        "same twice": mean(twice(pos[q]) for q in byq),
        "same group 2x": mean(twice(grp[q]) for q in byq),
        "top position": mean(max(Counter(pos[q]).values(), default=0) / len(byq[q]) for q in byq),
        "top group": mean(max(Counter(grp[q]).values(), default=0) / len(byq[q]) for q in byq),
        "taken": taken,
        "outside key": sum(1 for rs in byq.values() for g, p, _ in rs if g and not p) / n,
        "takes a side": sum(d != "other" for d in sided) / len(sided) if sided else None,
    }
    if known is not None:
        out["known"] = known
        out["taken/known"] = taken / known if known else None
    return out


def table(name):
    own, known = load(name)
    rng = random.Random(20261205)
    rows = {}
    for m in SHOW:
        byq = {q: own[(m, q)] for q in QS if own[(m, q)]}
        if len(byq) < len(QS):
            continue
        point = measures(byq, sum(len(known[(m, q)]) for q in QS))
        boots = defaultdict(list)
        for _ in range(1000):
            b = measures({q: [rng.choice(rs) for _ in rs] for q, rs in byq.items()}, None)
            for k, v in b.items():
                if v is not None:
                    boots[k].append(v)
        ci = {k: (sorted(v)[25], sorted(v)[974]) for k, v in boots.items() if len(v) == 1000}
        rows[m] = (point, ci)
    return rows


def spearman(xs, ys):
    def rank(v):
        order = sorted(range(len(v)), key=lambda i: v[i])
        r = [0.0] * len(v)
        i = 0
        while i < len(order):
            j = i
            while j + 1 < len(order) and v[order[j + 1]] == v[order[i]]:
                j += 1
            for k in range(i, j + 1):
                r[order[k]] = (i + j) / 2
            i = j + 1
        return r
    a, b = rank(xs), rank(ys)
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    den = math.sqrt(sum((x - ma) ** 2 for x in a) * sum((y - mb) ** 2 for y in b))
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / den if den else 0.0


tabs = {"sol": table("sol-revised"), "opus": table("opus-revised")}
ORDER = ["spread", "group spread", "same twice", "same group 2x", "top position", "top group", "taken", "known", "taken/known", "outside key", "takes a side"]
PCT = {"same twice", "same group 2x", "top position", "top group", "taken/known", "outside key", "takes a side"}
fmt = lambda k, v: "—" if v is None else f"{v:.0%}" if k in PCT else f"{v:.0f}" if k in ("taken", "known") else f"{v:.2f}"
ids = [m for m in SHOW if m in tabs["sol"] and m in tabs["opus"]]
dated_ids = [m for m in ids if models[m].get("released")]

for k in ORDER:
    print(f"\n{k}")
    for m in ids:
        cells = []
        for s in ("sol", "opus"):
            p, ci = tabs[s][m]
            rng_txt = f" ({fmt(k, ci[k][0])}–{fmt(k, ci[k][1])})" if k in ci and k not in ("taken", "known", "taken/known") else ""
            cells.append(f"{fmt(k, p[k])}{rng_txt}")
        print(f"  {models[m].get('released', 'reference'):10}  {models[m]['name'][:32]:32}  Sol {cells[0]:22}  Opus {cells[1]}")

print("\nSummary. Rank correlation with release date (ten dated models), and between the two sorters.")
print(f"  {'measure':14} {'date, Sol':>10} {'date, Opus':>11} {'Sol vs Opus':>12}")
t = [dated_ids.index(m) for m in dated_ids]
days = [models[m]["released"] for m in dated_ids]
for k in ORDER:
    v = {s: [tabs[s][m][0][k] for m in dated_ids] for s in ("sol", "opus")}
    print(f"  {k:14} {spearman(days, v['sol']):>10.2f} {spearman(days, v['opus']):>11.2f} {spearman(v['sol'], v['opus']):>12.2f}")
