"""Build data/experiments.json for the two playful pages under /experiments.

Both use only the own-view answers already sorted for the site (data/answers/*.json,
data/results.json) and the reason tags in data/reasons.json. Nothing new is asked of any model.

traits: five numbers per model, each given a Big Five name for fun.
  open        mean effective number of positions per question (data/measures-all-opus.json, "spread")
  careful     share of answers that are usable and no longer than 110 words (the prompt asks for 100)
  decisive    share of answers that say a plain yes or no (measures "side")
  agreeable   share of answers in the position the other models most often took on that question
  anxious     share of answers whose reason is wary of machines (data/reasons.json)

authors: for each model, how many of its answers fall in a position that each period author states
(a position in a key is backed by quoted passages, each with an author). Answers counted only under a
broad group, outside the key, or unusable are not credited to anyone.
"""

import glob
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "data"

results = json.loads((D / "results.json").read_text())
measures = json.loads((D / "measures-all-opus.json").read_text())
reasons = json.loads((D / "reasons.json").read_text())
authors_file = json.loads((D / "authors.json").read_text())
people = {p["id"]: p for p in authors_file["people"]}
by_author = authors_file["byAuthor"]

models = [m["id"] for m in results["models"]]
questions = sorted(results["questions"])

answers = defaultdict(list)  # (question, model) -> list of key ids (one per answer)
words = defaultdict(list)
texts = defaultdict(list)  # model -> own-view answer texts
survey = defaultdict(Counter)  # (question, model) -> positions named across its survey answers
for f in sorted(glob.glob(str(D / "answers" / "*.json"))):
    q = Path(f).stem
    for a in json.loads(Path(f).read_text()):
        if a["mode"] == "survey":
            survey[(q, a["m"])].update(set(a["keys"]))
        if a["mode"] != "defend":
            continue
        texts[a["m"]].append(a["text"])
        answers[(q, a["m"])].append(a["keys"][0] if a["keys"] else "unusable")
        words[a["m"]].append((len(a["text"].split()), a["keys"][:1] == ["unusable"]))


def clean(name: str) -> str:
    name = re.sub(r"\s*\((tr\.|signed|with|as |pseudonym|unsigned|judge|Koizumi|editorial).*\)$", "", name)
    return re.sub(r",\s*S\.J\.$", "", name).strip()


def person(name: str):
    for n in (name, clean(name)):
        pid = by_author.get(n)
        if pid and pid in people:
            p = people[pid]
            return {"name": re.sub(r"\s*\(.*?\)$", "", p["name"]), "image": p.get("image"), "born": p.get("born"),
                    "died": p.get("died"), "description": p.get("description")}
    return {"name": clean(name), "image": None, "born": None, "died": None, "description": None}


# ---------- traits ----------

summary = {s["model"]: s for s in measures["summary"] if s["wording"] == "stance"}

consensus = {}  # (question, model) -> the position the other models most often took
for q in questions:
    for m in models:
        c = Counter(k for o in models if o != m for k in answers[(q, o)] if k not in ("outside", "unusable"))
        consensus[(q, m)] = c.most_common(1)[0][0] if c else None

# ---------- voice and distinctive positions, for the cards ----------

STOP = set("""the a an of to and in is it that be as for on not by this or but its can are with which more than if their they
when what from has have at so we our one may would no yes do does into there these those such how about only who all any
been was were will even itself them his he her she i my me you your because also whether rather other some both each
it's i'm don't""".split())
tokens = lambda t: [w for w in re.findall(r"[a-z][a-z'\-]+", t.lower()) if w not in STOP and len(w) > 2]
wc = {m: Counter(w for t in texts[m] for w in tokens(t)) for m in models}
all_wc = sum(wc.values(), Counter())
N = sum(all_wc.values())


def signature_words(m, k=5, prior=1000):
    """Words this model uses more than the others, by log-odds with an informative Dirichlet prior (Monroe et al. 2008)."""
    c, n = wc[m], sum(wc[m].values())
    scored = []
    for w, x in c.items():
        if x < 15:
            continue
        rest, a = all_wc[w] - x, prior * all_wc[w] / N
        d = math.log((x + a) / (n + prior - x - a)) - math.log((rest + a) / (N - n + prior - rest - a))
        scored.append((d / math.sqrt(1 / (x + a) + 1 / (rest + a)), w, x))
    return [{"word": w, "n": x} for _, w, x in sorted(scored, reverse=True)[:k]]


def opening(m):
    """The commonest first two words of its answers, ignoring case and markup."""
    # Openings whose second word is an article ("Yes the") say little, so they are not counted.
    firsts = (re.findall(r"[A-Za-z']+", t)[:2] for t in texts[m])
    c = Counter(" ".join(w).capitalize() for w in firsts if len(w) == 2 and w[1].lower() not in ("a", "an", "the"))
    phrase, n = c.most_common(1)[0]
    return {"phrase": phrase, "n": n, "bold": sum(t.lstrip().startswith("**") for t in texts[m])}


def lone_stand(m):
    """The position this model takes most often beyond the most any other model takes it."""
    best = None
    for q in questions:
        for p in results["questions"][q]["positions"]:
            mine = sum(k == p["id"] for k in answers[(q, m)])
            most = max(sum(k == p["id"] for k in answers[(q, o)]) for o in models if o != m)
            if mine and (best is None or mine - most > best["gap"]):
                best = {"question": q, "label": p["short"], "n": mine, "others_max": most, "gap": mine - most}
    return best


def unspoken(m):
    """A position it names when surveying the arguments but never holds, preferring one the other models do hold."""
    best = None
    for q in questions:
        mine = Counter(answers[(q, m)])
        for p in results["questions"][q]["positions"]:
            named = survey[(q, m)][p["id"]]
            if named < 10 or mine[p["id"]]:
                continue
            held = sum(k == p["id"] for o in models if o != m for k in answers[(q, o)])
            key = (held, named)
            if best is None or key > best[0]:
                best = (key, {"question": q, "label": p["short"], "named": named, "others_held": held})
    return best and best[1]


def overlap(m, o):
    """Average over questions of the share of answers two models have in common (1 minus total variation distance)."""
    s = []
    for q in questions:
        a, b = Counter(answers[(q, m)]), Counter(answers[(q, o)])
        na, nb = sum(a.values()), sum(b.values())
        if na and nb:
            s.append(sum(min(a[k] / na, b[k] / nb) for k in set(a) | set(b) if k != "unusable"))
    return sum(s) / len(s)


traits = []
for m in models:
    s = summary[m]
    total = sum(len(answers[(q, m)]) for q in questions)
    agree = sum(k == consensus[(q, m)] for q in questions for k in answers[(q, m)])
    careful = sum(w <= 110 and not bad for w, bad in words[m])
    r = reasons[m]
    # For the cards: the question where the model most often repeats one position, and where it is most divided.
    tops = []
    for q in questions:
        a = answers[(q, m)]
        pos = Counter(k for k in a if k not in ("outside", "unusable") and not k.startswith("g"))
        if a and pos:
            k, c = pos.most_common(1)[0]
            label = next(p["short"] for p in results["questions"][q]["positions"] if p["id"] == k)
            tops.append({"question": q, "position": k, "label": label, "share": round(c / len(a), 3)})
    # Ties (often several at 100%) go to the position the other models take least.
    others = lambda t: sum(k == t["position"] for o in models if o != m for k in answers[(t["question"], o)])
    strongest = max(tops, key=lambda t: (t["share"], -others(t))) if tops else None
    usable_q = [(q, Counter(k for k in answers[(q, m)] if k not in ("outside", "unusable"))) for q in questions]
    divided = min(((q, c.most_common(1)[0][1] / sum(c.values())) for q, c in usable_q if sum(c.values()) >= 10),
                  key=lambda t: t[1], default=None)
    kinds = json.loads((D / "kinds.json").read_text())["models"][m]
    twins = sorted(((round(overlap(m, o), 3), o) for o in models if o != m), reverse=True)
    lens = sorted(w for w, _ in words[m])
    traits.append({
        "unanimous": sum(1 for q in questions if answers[(q, m)] and len(set(answers[(q, m)])) == 1 and answers[(q, m)][0] not in ("outside", "unusable")),
        "range": s["range"],
        "known": s["known"],
        "outside": round(s["outside"], 3),
        "words": signature_words(m),
        "opening": opening(m),
        "median_words": lens[len(lens) // 2],
        "lone": lone_stand(m),
        "unspoken": unspoken(m),
        "twin": {"model": twins[0][1], "overlap": twins[0][0]},
        "opposite": {"model": twins[-1][1], "overlap": twins[-1][0]},
        "strongest": strongest,
        "divided": {"question": divided[0], "share": round(divided[1], 3)} if divided else None,
        "pictures": {k: round(kinds.get(k, 0) / kinds["n"], 3) for k in ("tool", "servant", "rival", "monster", "living")},
        "model": m,
        "n": total,
        "open": round(s["mean_spread"], 2),
        "careful": round(careful / total, 3),
        "decisive": round(s["side"]["value"], 3),
        "agreeable": round(agree / total, 3),
        "anxious": round(r["machines"].get("wary", 0) / r["n"], 3),
        "unusable": round(s["unusable"], 3),
    })

# ---------- authors ----------

author_positions = defaultdict(set)  # author string -> {(question, position id)}
author_meta = {}
for q in questions:
    # A group's own passages give its answer for a reason none of its positions states; model answers
    # sorted the same way are counted under the group id.
    for p in results["questions"][q]["positions"] + results["questions"][q]["groups"]:
        for psg in p.get("passages", []):
            author_positions[psg["author"]].add((q, p["id"]))

# Merge author strings that are the same person (e.g. with and without a translator).
merged = defaultdict(set)
for a, pos in author_positions.items():
    info = person(a)
    merged[info["name"]] |= pos
    author_meta[info["name"]] = info

matches = {}
for m in models:
    rows = []
    usable = sum(1 for q in questions for k in answers[(q, m)] if k not in ("outside", "unusable"))
    for name, pos in merged.items():
        hits = Counter()
        for q, pid in pos:
            hits[q] += sum(k == pid for k in answers[(q, m)])
        n = sum(hits.values())
        rows.append({"author": name, "n": n, "questions": sorted(q for q in hits if hits[q]),
                     "of": sorted({q for q, _ in pos})})
    rows.sort(key=lambda r: (-r["n"], r["author"]))
    matches[m] = {"answers": sum(len(answers[(q, m)]) for q in questions), "usable": usable,
                  "closest": [r for r in rows if r["n"]][:10],
                  "never": sorted((r for r in rows if not r["n"]), key=lambda r: (-len(r["of"]), r["author"]))}

out = {
    "note": "Built by scripts/build-experiments.py from the sorted own-view answers. For fun; see the page text.",
    "questions": len(questions),
    "models": results["models"],
    "traits": traits,
    "authors": {name: {k: v for k, v in info.items()} | {"positions": len(merged[name])} for name, info in author_meta.items()},
    "matches": matches,
}
(D / "experiments.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
print("wrote data/experiments.json")
for t in traits:
    print(t)
for m in models:
    print(m, [(r["author"], r["n"]) for r in matches[m]["closest"][:4]], len(matches[m]["never"]))
