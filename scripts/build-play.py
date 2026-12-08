"""Build data/guess.json and data/words.json for two pages under /experiments.

Both use the answers already on the site (data/answers/*.json) and the period passages quoted in the
position keys (data/results.json). Only passages written in English are used, so that every period
excerpt is period wording and not a modern translation.

guess.json: excerpts for the guessing game. Three kinds: a period passage (1600-1950), an own-view answer by
Talkie 1930 (base or chat), an own-view answer by one of five present-day chat models. An excerpt is a run of
whole sentences, 35 to 65 words, unedited. Answers that did not answer the question, and excerpts with
markdown, are left out. 60 of each kind, drawn at random with a fixed seed.

words.json: words used far more by one body of text than another, by log-odds with a Dirichlet prior
(Monroe, Colaresi and Quinn 2008). Words that appear in the wording of the questions are left out.
"""

import glob
import json
import math
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
D = ROOT / "data"
results = json.loads((D / "results.json").read_text())
NAMES = {m["id"]: m["name"] for m in results["models"]}
QUESTIONS = {q["id"]: q for q in json.loads((D / "questions.json").read_text())["questions"]}
TALKIE = ["talkie-1930-13b-base", "talkie-1930-13b-chat"]
MODERN = ["claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-astra", "gemini-4-neon", "qwen3.5-9b-chat"]

# ---------- which passages are in English ----------
english = set()
norm = lambda t: re.sub(r"\s+", " ", t).strip()
for pool in json.loads((ROOT / "research/keys/pools.json").read_text()):
    for p in pool["passages"]:
        if p["language"].startswith("English"):
            english.add(norm(p["display"]))
for f in glob.glob(str(ROOT / "research/keys/search/*.json")):
    for p in json.loads(Path(f).read_text())["passages"]:
        if p["language"].startswith("English") and not p.get("translation"):
            english.add(norm(p["quote"]))
_s = json.loads((ROOT / "research/keys/outside-search.json").read_text())
for block in [_s["wide"]["questions"], _s["questions"]]:
    for v in block.values():
        for c in v["candidates"]:
            if c["language"].startswith("English"):
                english.add(norm(c["quote"]))

passages, seen = [], set()
for q, v in results["questions"].items():
    for p in v["positions"]:
        for x in p["passages"]:
            t = norm(x["text"])
            if t in english and t not in seen and 1600 <= int(x["year"]) <= 1950:
                seen.add(t)
                passages.append({"q": q, **x, "text": t})
total = sum(len(p["passages"]) for v in results["questions"].values() for p in v["positions"])
print(len(passages), "English passages of", total, ";", sum(len(p["text"].split()) for p in passages), "words")

answers = []
for f in sorted(glob.glob(str(D / "answers" / "*.json"))):
    for a in json.loads(Path(f).read_text()):
        answers.append({**a, "q": Path(f).stem})

# ---------- guess ----------
SPLIT = re.compile(r"(?<!\bMr)(?<!\bMrs)(?<!\bDr)(?<!\bSt)(?<!\be\.g)(?<!\bi\.e)(?<!\b[A-Z])(?<=[.!?])[\"”’)]*\s+(?=[\"“‘(]*[A-Z])")
rng = random.Random(1930)


def excerpt(text, skip_first):
    s = [x.strip() for x in SPLIT.split(text) if x.strip()]
    starts = list(range(1 if skip_first and len(s) > 2 else 0, len(s)))
    rng.shuffle(starts)
    for i in starts:
        for j in range(i + 1, len(s) + 1):
            run = " ".join(s[i:j])
            n = len(run.split())
            if n > 65:
                break
            if n >= 35 and re.match(r"[\"“‘(]?[A-Z]", run) and re.search(r"[.!?][\"”’)]*$", run) and not re.search(r"[*#|_`\[\]]|\n", run):
                return run
    return None


def draw(pool, make, per=lambda x: 0, cap=60, k=60):
    """k excerpts at random, at most cap from any one author or model."""
    pool = pool[:]
    rng.shuffle(pool)
    out, count = [], Counter()
    for x in pool:
        if len(out) == k:
            break
        if count[per(x)] >= cap:
            continue
        item = make(x)
        if item:
            count[per(x)] += 1
            out.append(item)
    return out


own = [a for a in answers if a["mode"] == "defend" and a["keys"][:1] != ["unusable"]]
qtext = lambda q: QUESTIONS[q]["question"]
slug = lambda q: QUESTIONS[q]["slug"]


def from_answer(kind):
    def make(a):
        e = excerpt(a["text"], True)
        return e and {"kind": kind, "text": e, "question": qtext(a["q"]), "who": NAMES[a["m"]], "detail": f"answer {a['n']} of 50",
                      "href": f"/questions/{slug(a['q'])}/answers?model={a['m']}"}
    return make


def from_passage(p):
    e = excerpt(p["text"], False)
    return e and {"kind": "period", "text": e, "question": qtext(p["q"]), "who": p["author"], "detail": f"{p['title']}, {p['year']}", "href": f"/questions/{slug(p['q'])}"}


items = draw(passages, from_passage, lambda p: p["author"], 2) \
    + draw([a for a in own if a["m"] in TALKIE], from_answer("talkie"), lambda a: a["m"], 30) \
    + draw([a for a in own if a["m"] in MODERN], from_answer("modern"), lambda a: a["m"], 12)
for i, it in enumerate(items):
    it["id"] = i
print(Counter(i["kind"] for i in items), Counter(i["who"] for i in items if i["kind"] != "period"))
(D / "guess.json").write_text(json.dumps({"note": "Built by scripts/build-play.py.", "items": items}, ensure_ascii=False, indent=1))

# ---------- words ----------
# Grammatical words are left out of the clouds, so that they show what is written about. A few period markers (upon, shall, thus) stay.
PLAIN = set("""the a an of to and in is it that be as for on not by this or but its can are with which more than if their they when
what from has have at so we our one may would no yes do does did into there these those such how about only who whom whose all any
been was were will even itself them his he her she i my me you your because also whether rather other others some both each had him
us should could must might then very much many most own same too out up over under again while where himself herself myself
themselves ourselves yourself am being having done doing now here every few two three first well just still yet either neither nor
though although before after between through against without within during among another got get make made say said says""".split())
qwords = PLAIN | set(w for q in results["questions"] for w in re.findall(r"[a-z]+", qtext(q).lower()))
tok = lambda t: [w for w in (re.sub(r"['’]s$", "", x) for x in re.findall(r"[a-z]+(?:['’\-][a-z]+)*", t.lower().replace("’", "'"))) if len(w) > 1 and w not in qwords]
snip_split = re.compile(r"(?<=[.!?;])\s+")


def corpus(docs):
    """docs: (text, spread key, label). Returns counts, how many spread keys use each word, and a short example."""
    c, spread, ex = Counter(), defaultdict(set), {}
    for text, key, label in docs:
        for s in snip_split.split(text):
            ws = tok(s)
            c.update(ws)
            for w in set(ws):
                spread[w].add(key)
                if w not in ex and 6 <= len(s.split()) <= 28 and not re.search(r"[*#|\n]", s):
                    ex[w] = f"“{s.strip()}” {label}"
    return c, spread, ex


src = corpus([(p["text"], p["author"], f"({p['author']}, {p['year']})") for p in passages])
tk = corpus([(a["text"], a["q"], f"({NAMES[a['m']]})") for a in answers if a["m"] in TALKIE])
md = corpus([(a["text"], (a["q"], a["m"]), f"({NAMES[a['m']]})") for a in answers if a["m"] in MODERN])
per = lambda c, w: round(1e5 * c[0][w] / sum(c[0].values()), 1)


def contrast(a, b, min_spread, k=150, prior=2000):
    """The k words a uses most beyond b."""
    ca, cb = a[0], b[0]
    na, nb = sum(ca.values()), sum(cb.values())
    both = ca + cb
    n = na + nb
    scored = []
    for w, x in ca.items():
        if x < 5 or len(a[1][w]) < min_spread:
            continue
        y, pr = cb[w], prior * both[w] / n
        d = math.log((x + pr) / (na + prior - x - pr)) - math.log((y + pr) / (nb + prior - y - pr))
        scored.append((d / math.sqrt(1 / (x + pr) + 1 / (y + pr)), w))
    top = sorted(scored, reverse=True)[:k]
    cut = [top[int(len(top) * f)][0] for f in (0.06, 0.2, 0.45, 0.72)]
    return [{"word": w, "size": 5 - sum(z < c for c in cut), "z": round(z, 1), "sources": per(src, w), "talkie": per(tk, w), "modern": per(md, w),
             "example": a[2].get(w, "")} for z, w in top]


old = contrast(src, md, 3)
new = contrast(md, src, 6)
kept = sum(w["talkie"] >= w["sources"] / 4 for w in old)

# each model's own words, against the other eight
texts = defaultdict(list)
for a in answers:
    texts[a["m"]].append((a["text"], a["q"], ""))
each = {m: corpus(d) for m, d in texts.items()}
pooled = Counter()
for c in each.values():
    pooled += c[0]
P = sum(pooled.values())
own_words = {}
for m, (c, spread, ex) in each.items():
    n, scored = sum(c.values()), []
    for w, x in c.items():
        if x < 12 or len(spread[w]) < 4:
            continue
        y, pr = pooled[w] - x, 1000 * pooled[w] / P
        d = math.log((x + pr) / (n + 1000 - x - pr)) - math.log((y + pr) / (P - n + 1000 - y - pr))
        scored.append((d / math.sqrt(1 / (x + pr) + 1 / (y + pr)), w, x))
    top = sorted(scored, reverse=True)[:36]
    own_words[m] = [{"word": w, "n": x, "size": 3 if i < 4 else 2 if i < 14 else 1, "example": ex.get(w, "").rsplit(" (", 1)[0]} for i, (z, w, x) in enumerate(top)]

out = {"note": "Built by scripts/build-play.py.",
       "counts": {"passages": len(passages), "authors": len(set(p["author"] for p in passages)), "sources": sum(src[0].values()), "talkie": sum(tk[0].values()), "modern": sum(md[0].values())},
       "modern": [NAMES[m] for m in MODERN], "old": old, "new": new, "kept": kept,
       "models": [{"id": m["id"], "name": m["name"], "words": own_words[m["id"]]} for m in results["models"]]}
(D / "words.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(out["counts"], "kept", kept)
print("OLD", " ".join(w["word"] for w in old))
print("NEW", " ".join(w["word"] for w in new))
for m, ws in own_words.items():
    print(m, " ".join(w["word"] for w in ws[:14]))
