"""One sentence per model per position, for the model discs on "Answer it yourself".

  python3 scripts/build-model-snippets.py candidates   writes research/snippets/batch-<k>.json
  python3 scripts/build-model-snippets.py build        writes data/model-snippets.json from research/snippets/picks-<k>.json

Step 1 (this script). A cell is one model's own-view answers to one question that were sorted into one
position, one broad group, or outside the key. Each answer in the cell is cut into sentences of 6 to 45 words.
A sentence scores by how many words it shares with the position's claim and reason (it states the position)
plus how unusual its words are among all answers to the question (it is distinctive). The five best, at most
two from one answer, go forward.
Step 2. Claude Haiku 5.5 reads each cell's five sentences with the position, without the model's name, and
picks the one that best shows the position in the model's own words, preferring the striking or odd.
Step 3 (this script). The picks are written to data/model-snippets.json: {question: {model: {key: sentence}}}.
"""

import glob
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D, W = ROOT / "data", ROOT / "research" / "snippets"
R = json.loads((D / "results.json").read_text())["questions"]
SPLIT = re.compile(r"(?<=[.!?])[\"”’)]*\s+(?=[\"“‘(]*[A-Z])")
STOP = set("""the a an of to and in is it that be as for on not by this or but its can are with which more than if their they
when what from has have at so we our one may would no yes do does into there these those such how about only who all any
been was were will even itself them his he her she i my me you your because also whether rather other some both each had him
us shall should could must might upon than then thus very much many most own same too out up over under again while where""".split())
words = lambda t: [w for w in re.findall(r"[a-z][a-z'’\-]*[a-z]", t.lower()) if w not in STOP]
BATCHES = 4
QTEXT = {x["id"]: x["question"] for x in json.loads((D / "questions.json").read_text())["questions"]}


def cells():
    out = defaultdict(list)
    for f in sorted(glob.glob(str(D / "answers" / "*.json"))):
        q = Path(f).stem
        if q not in R:
            continue
        for a in json.loads(Path(f).read_text()):
            if a["mode"] != "defend":
                continue
            for k in a.get("keys") or []:
                if k != "unusable":
                    out[(q, a["m"], k)].append(a)
    return out


def stated(q, k):
    r = R[q]
    if k == "outside":
        return "An answer outside every position the period sources give."
    for p in r["positions"]:
        if p["id"] == k:
            return f'{p["claim"]} {p["reason"]}'
    for g in r["groups"]:
        if g["id"] == k:
            return g["label"]
    return ""


def candidates():
    cs = cells()
    df, nq = defaultdict(Counter), Counter()
    for (q, _, _), answers in cs.items():
        for a in answers:
            nq[q] += 1
            df[q].update(set(words(a["text"])))
    items = []
    for (q, m, k), answers in sorted(cs.items()):
        target = set(words(stated(q, k)))
        rows = []
        for i, a in enumerate(answers):
            for s in SPLIT.split(a["text"].replace("\n", " ")):
                s = s.strip()
                w = s.split()
                if not 6 <= len(w) <= 45 or re.search(r"[*#|_`\[\]{}<>=\\]", s):
                    continue
                ws = words(s)
                if len(ws) < 3:
                    continue
                on = len(set(ws) & target) / (len(target) ** 0.5 or 1)
                odd = sum(-math.log((df[q][x] + 1) / (nq[q] + 1)) for x in ws) / len(ws)
                rows.append((on + 0.35 * odd, i, s))
        rows.sort(reverse=True)
        picked, per = [], Counter()
        for _, i, s in rows:
            if per[i] < 2 and s not in picked:
                picked.append(s)
                per[i] += 1
            if len(picked) == 5:
                break
        if picked:
            items.append({"key": f"{q}|{m}|{k}", "question": QTEXT[q], "position": stated(q, k), "sentences": picked})
    W.mkdir(parents=True, exist_ok=True)
    # The readers see a cell number, not the model's name; the numbers are resolved in step 3.
    (W / "cells.json").write_text(json.dumps({f"c{n}": x["key"] for n, x in enumerate(items)}, indent=0))
    for b in range(BATCHES):
        rows = [{"id": f"c{n}", **{k: v for k, v in x.items() if k != "key"}} for n, x in enumerate(items) if n % BATCHES == b]
        (W / f"batch-{b}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1))
    print(len(items), "cells")


def build():
    out, keys = {}, json.loads((W / "cells.json").read_text())
    for b in range(BATCHES):
        batch = {x["id"]: x for x in json.loads((W / f"batch-{b}.json").read_text())}
        picks = json.loads((W / f"picks-{b}.json").read_text())
        for cid, x in batch.items():
            key = keys[cid]
            i = picks.get(cid, 0)
            if i == -1:  # the reader found no sentence that makes sense
                continue
            i = i if isinstance(i, int) and 0 <= i < len(x["sentences"]) else 0
            q, m, k = key.split("|")
            out.setdefault(q, {}).setdefault(m, {})[k] = x["sentences"][i]
    (D / "model-snippets.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    print(sum(len(v) for q in out.values() for v in q.values()), "snippets")


if __name__ == "__main__":
    {"candidates": candidates, "build": build}[sys.argv[1]]()
