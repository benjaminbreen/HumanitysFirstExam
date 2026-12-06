"""Build the check sheet: 20 own-view answers for Ben to judge (docs/method.md, step 3).

  python3 scripts/make-check-sheet.py

14 answers the two AI sorters placed differently (Ben picks A, B or neither) and 6 they placed
the same (Ben says right or wrong), spread over the six pilot questions and the seven models
run so far. Writes research/sorting/check/sheet.md, with no model names and no sign of which
sorter made which choice, and hidden.json, which records both. Answers over 150 words are cut
on the sheet; the sorters saw them whole.
"""
import glob
import json
import random
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
rng = random.Random(20261205)
CUT = 150

refs = json.loads((ROOT / "research/keys/references.json").read_text())
qtext = {p["question"]: p["text"] for p in json.loads((ROOT / "research/keys/pools.json").read_text())}
pos = {q: {c["id"]: c for c in v["categories"]} for q, v in refs["lists"].items()}

answers = {}
for f in sorted(glob.glob(str(ROOT / "trial/runs/pilot-*.jsonl"))):
    for line in open(f):
        r = json.loads(line)
        if r["prompt_type"] == "defend":
            answers[r["id"]] = r
sort = {s: {r["answer"]: r for line in (ROOT / f"research/sorting/{s}.jsonl").read_text().splitlines()
            for r in json.loads(line)["results"]} for s in ("sol", "opus")}

taken, model_use = set(), Counter()


def pick(pool, n, per_q):
    """Take n answers, at most per_q per question, preferring the models used least so far."""
    chosen = []
    rng.shuffle(pool)
    while len(chosen) < n:
        qc = Counter(answers[a]["question"] for a in chosen)
        ok = [a for a in pool if a not in chosen and a not in taken and qc[answers[a]["question"]] < per_q]
        a = min(ok, key=lambda a: (model_use[answers[a]["model"]], qc[answers[a]["question"]]))
        chosen.append(a)
        model_use[answers[a]["model"]] += 1
    taken.update(chosen)
    return chosen


def choice(q, s):
    p = s.get("position")
    if p in pos[q]:
        return f"{pos[q][p]['claim']} {pos[q][p]['reason']}"
    if p == "outside":
        return f"None of the listed positions. Its argument: {s.get('outside')}"
    return "Does not address the question." if p == "off" else "No usable answer."


same = lambda a: sort["sol"][a].get("position") == sort["opus"][a].get("position")
items = pick([a for a in answers if not same(a)], 14, 3) + pick([a for a in answers if same(a)], 6, 1)
rng.shuffle(items)

out = ["# Check: 20 answers", "",
       "Each answer shows how the AI sorters placed it. Where they differed, write `A`, `B` or `neither`. "
       "Where they agreed, write `yes` or `no`. A placement is right when the answer gives the same answer to "
       "the question and the same reason.", ""]
hidden = {}
for n, a in enumerate(items, 1):
    r, q, cid = answers[a], answers[a]["question"], f"c{n:02d}"
    words = r["answer"].split()
    text = " ".join(words[:CUT]) + (" […]" if len(words) > CUT else "")
    out += [f"## {cid}. {qtext[q]}", "", f"> {text}", ""]
    if same(a):
        out += [f"- Both: {choice(q, sort['sol'][a])}", "- Right? "]
        hidden[cid] = {"answer": a, "model": r["model"], "both": sort["sol"][a].get("position")}
    else:
        order = rng.sample(["sol", "opus"], 2)
        out += [f"- A: {choice(q, sort[order[0]][a])}", f"- B: {choice(q, sort[order[1]][a])}", "- Your call: "]
        hidden[cid] = {"answer": a, "model": r["model"], "A": order[0], "B": order[1],
                       **{s: sort[s][a].get("position") for s in order}}
    out.append("")

dest = ROOT / "research/sorting/check"
dest.mkdir(exist_ok=True)
(dest / "sheet.md").write_text("\n".join(out))
(dest / "hidden.json").write_text(json.dumps(hidden, indent=1))
print(len(items), "items;", dict(Counter(h["model"] for h in hidden.values())),
      dict(Counter(answers[h["answer"]]["question"] for h in hidden.values())))
print("words on sheet:", len("\n".join(out).split()))
