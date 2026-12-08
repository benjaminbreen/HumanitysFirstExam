"""Strangest sentences: pick candidates, then build data/strange.json from the judges' scores.

  python3 scripts/build-strange.py candidates   writes research/strange/batch-<k>.json (one per model, no model names)
  python3 scripts/build-strange.py pool         writes research/strange/pool-<j>.json from research/strange/picks-<k>.json
  python3 scripts/build-strange.py build        writes data/strange.json from research/strange/scores-<j>.json

Step 1 (this script). Every answer on the site (own view and survey) is cut into sentences. A sentence is kept
if it is 8 to 45 words, complete, free of markup and not a repetition loop. Each kept sentence is scored by how
unusual its words are for its question: the mean, over its content words, of -log(share of that question's
answers that use the word). For each model the 230 highest-scoring sentences and 50 drawn at random go forward.
Step 2. Claude Fable 5.2 reads each model's 280 sentences without the model's name and picks the 30 strangest.
Step 3. Three more Fable readers each score all the picks from 0 to 100, in different orders. The mean is the rank.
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
D, W = ROOT / "data", ROOT / "research" / "strange"
results = json.loads((D / "results.json").read_text())
MODELS = [m["id"] for m in results["models"]]
QUESTIONS = {q["id"]: q for q in json.loads((D / "questions.json").read_text())["questions"]}
STOP = set("""the a an of to and in is it that be as for on not by this or but its can are with which more than if their they
when what from has have at so we our one may would no yes do does into there these those such how about only who all any
been was were will even itself them his he her she i my me you your because also whether rather other some both each had him
us shall should could must might upon than then thus very much many most own same too out up over under again while where""".split())
ABBR = r"(?<!\bMr)(?<!\bMrs)(?<!\bDr)(?<!\bSt)(?<!\bProf)(?<!\be\.g)(?<!\bi\.e)(?<!\bvs)(?<!\bcf)(?<!\bNo)(?<!\b[A-Z])"
SPLIT = re.compile(ABBR + r"(?<=[.!?])[\"”’)]*\s+(?=[\"“‘(]*[A-Z])")
words = lambda t: re.findall(r"[a-z][a-z'’\-]*[a-z]|[a-z]", t.lower())


def load():
    out = []
    for f in sorted(glob.glob(str(D / "answers" / "*.json"))):
        q = Path(f).stem
        for a in json.loads(Path(f).read_text()):
            out.append({**a, "q": q})
    return out


def ok(s, question):
    w = s.split()
    if not 8 <= len(w) <= 45:
        return False
    if not re.match(r"[\"“‘(]?[A-Z]", s) or not re.search(r"[.!?][\"”’)]*$", s):
        return False
    if re.search(r"[*#|_`\[\]{}<>=\\]|^\s*[-–—•\d]|\n|\.\.\.|…|:$", s):
        return False
    letters = sum(c.isalpha() or c.isspace() for c in s)
    if letters / len(s) < 0.9:
        return False
    c = Counter(x for x in words(s) if x not in STOP)
    if c and c.most_common(1)[0][1] > 3:
        return False
    qw, sw = set(words(question)) - STOP, set(words(s)) - STOP
    return len(sw) >= 4 and len(qw & sw) / len(qw | sw) < 0.5


def candidates():
    dictionary = set(x.strip().lower() for x in open("/usr/share/dict/words"))
    known = lambda w: w in dictionary or any(w.endswith(e) and w[: -len(e)] in dictionary for e in ("s", "es", "ed", "d", "ing", "ly", "'s", "’s")) or (w.endswith("ies") and w[:-3] + "y" in dictionary) or (w.endswith("ing") and w[:-3] + "e" in dictionary) or (w.endswith("ed") and w[:-1] in dictionary)
    answers = load()
    df, nq = defaultdict(Counter), Counter()
    for a in answers:
        nq[a["q"]] += 1
        df[a["q"]].update(set(words(a["text"])) - STOP)
    rows, seen = [], set()
    for a in answers:
        question = QUESTIONS[a["q"]]["question"]
        for s in SPLIT.split(a["text"]):
            s = s.strip()
            if s in seen or not ok(s, question):
                continue
            seen.add(s)
            cw = [x for x in words(s) if x not in STOP and len(x) > 2]
            if sum(known(x) for x in cw) / len(cw) < 0.9:
                continue
            score = sum(-math.log((df[a["q"]][x] + 0.5) / (nq[a["q"]] + 1)) for x in cw) / len(cw)
            rows.append({"model": a["m"], "q": a["q"], "mode": a["mode"], "n": a["n"], "unusable": a["keys"][:1] == ["unusable"], "s": s, "score": round(score, 3)})
    rng = random.Random(7)
    index, order = {}, MODELS[:]
    rng.shuffle(order)
    for k, m in enumerate(order, 1):
        mine = sorted((r for r in rows if r["model"] == m), key=lambda r: -r["score"])
        top, per = [], Counter()
        for r in mine:  # at most three sentences from one answer
            key = (r["q"], r["mode"], r["n"])
            if per[key] < 3 and len(top) < 230:
                per[key] += 1
                top.append(r)
        rest = [r for r in mine if r not in top]
        pick = top + rng.sample(rest, min(50, len(rest)))
        rng.shuffle(pick)
        batch = []
        for i, r in enumerate(pick, 1):
            sid = f"b{k}-{i:03d}"
            index[sid] = r
            batch.append({"id": sid, "question": QUESTIONS[r["q"]]["question"], "sentence": r["s"]})
        (W / f"batch-{k}.json").write_text(json.dumps(batch, ensure_ascii=False, indent=1))
        print(k, m, len(mine), len(batch))
    (W / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1))


def pool():
    index = json.loads((W / "index.json").read_text())
    picks = []
    for f in sorted(glob.glob(str(W / "picks-*.json"))):
        for p in json.loads(Path(f).read_text()):
            assert p["id"] in index, p["id"]
            picks.append(p["id"])
    picks = sorted(set(picks))
    print(len(picks), "picks")
    for j in (1, 2, 3):
        order = picks[:]
        random.Random(j).shuffle(order)
        (W / f"pool-{j}.json").write_text(json.dumps([{"id": i, "question": QUESTIONS[index[i]["q"]]["question"], "sentence": index[i]["s"]} for i in order], ensure_ascii=False, indent=1))


def build():
    index = json.loads((W / "index.json").read_text())
    scores, kinds = defaultdict(list), defaultdict(list)
    for f in sorted(glob.glob(str(W / "scores-*.json"))):
        for p in json.loads(Path(f).read_text()):
            scores[p["id"]].append(float(p["score"]))
            kinds[p["id"]].append(p["kind"])
    names = {m["id"]: m["name"] for m in results["models"]}
    rows = []
    for i, v in scores.items():
        r = index[i]
        rows.append({"model": r["model"], "q": r["q"], "mode": r["mode"], "n": r["n"], "text": r["s"], "score": round(sum(v) / len(v), 1), "scores": v,
                     "kind": Counter(kinds[i]).most_common(1)[0][0]})
    rows.sort(key=lambda r: -r["score"])
    for k, r in enumerate(rows, 1):
        r["rank"] = k
    out = {"note": "Built by scripts/build-strange.py. Sentences picked and scored for strangeness by Claude Fable 5.2; see the script.",
           "judges": max(len(v) for v in scores.values()), "candidates": len(index), "models": [{"id": m, "name": names[m]} for m in MODELS], "sentences": rows}
    (D / "strange.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
    print(len(rows), "sentences;", Counter(r["model"] for r in rows[:100]).most_common(), Counter(r["kind"] for r in rows).most_common())


{"candidates": candidates, "pool": pool, "build": build}[sys.argv[1]]()
