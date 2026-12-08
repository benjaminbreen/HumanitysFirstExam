"""Which model answers come closest to the period passages, by argument and by style (Ben, 7 Dec 2026).

  python3 scripts/match-passages.py embed     embed answers and passages (OpenAI, cached in research/matching/)
  python3 scripts/match-passages.py match     write research/matching/matches.json and checks/ for the Opus check
  python3 scripts/match-passages.py report    merge the Opus check and print a summary

Argument: each own-view answer and each key passage is embedded (text-embedding-3-large). Within a
question, the passages' mean vector is subtracted from each passage and the answers' mean vector from
each answer, so neither the shared topic nor the gap in register between the two sets dominates. Each answer is then compared only with the passages of the position Opus sorted it into
(all passages of the group if it was sorted to a group; all passages if outside or unusable).

Style: Burrows' Delta (mean absolute difference of z-scored frequencies of the 150 most common
words) to the frontier models' answers minus Delta to the period passages; see delta_scores.
Answers are about 100 words, so single scores are noisy; per-model medians are what to read.
"""
import json, os, sys, re, gzip, random, statistics, urllib.request
from collections import Counter, defaultdict
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "research/matching"
QS = ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"]
MODEL = "text-embedding-3-large"
TOP = 3  # candidates per model per question sent to the Opus check


def load():
    R = json.load(open(ROOT / "data/results.json"))["questions"]
    passages, answers = [], []
    for q in QS:
        seen = {}
        for p in R[q]["positions"]:
            for x in p["passages"]:
                k = (x["author"], x["text"][:80])
                if k not in seen:
                    seen[k] = {"id": f"{q}-P{len(seen)+1:02d}", "q": q, "author": x["author"], "title": x["title"],
                               "year": x["year"], "text": x["text"].strip(), "positions": [], "groups": []}
                    passages.append(seen[k])
                seen[k]["positions"].append(p["id"])
        for g in R[q]["groups"]:
            gid = g.get("id")
            for p in R[q]["positions"]:
                if p.get("group") == g.get("label", g.get("text")) or p["id"] in g.get("positions", []):
                    for x in passages:
                        if x["q"] == q and p["id"] in x["positions"] and gid not in x["groups"]:
                            x["groups"].append(gid)
        for i, a in enumerate(json.load(open(ROOT / f"data/answers/{q}.json"))):
            if a["mode"] == "defend":
                answers.append({"id": f"{q}-{a['m']}-{a['n']}", "q": q, "m": a["m"], "n": a["n"],
                                "key": a["keys"][0] if a["keys"] else "unusable", "text": a["text"] or ""})
    return R, passages, answers


def key():
    for line in open(ROOT / ".env.local"):
        if line.startswith("OPENAI_API_KEY="):
            return line.split("=", 1)[1].strip().strip('"')


def embed():
    _, P, A = load()
    texts = [x["text"] for x in P] + [a["text"][:6000] or " " for a in A]
    ids = [x["id"] for x in P] + [a["id"] for a in A]
    OUT.mkdir(parents=True, exist_ok=True)
    cache = OUT / "embeddings.npz"
    have = dict(zip(*np.load(cache, allow_pickle=True).values())) if cache.exists() else {}
    todo = [(i, t) for i, t in zip(ids, texts) if i not in have]
    k = key()
    for s in range(0, len(todo), 200):
        batch = todo[s:s+200]
        req = urllib.request.Request("https://api.openai.com/v1/embeddings",
                                     data=json.dumps({"model": MODEL, "input": [t for _, t in batch]}).encode(),
                                     headers={"Authorization": f"Bearer {k}", "Content-Type": "application/json"})
        d = json.load(urllib.request.urlopen(req, timeout=120))
        for (i, _), e in zip(batch, d["data"]):
            have[i] = np.array(e["embedding"], dtype=np.float32)
        print(f"embedded {min(s+200, len(todo))}/{len(todo)}", file=sys.stderr)
    keys = list(have)
    np.savez(cache, ids=np.array(keys, dtype=object), vecs=np.stack([have[i] for i in keys]))


def vectors():
    d = np.load(OUT / "embeddings.npz", allow_pickle=True)
    return dict(zip(d["ids"], d["vecs"]))


# Burrows' Delta
TOK = re.compile(r"[a-z]+(?:'[a-z]+)?")


def freqs(text, words):
    t = TOK.findall(text.lower().replace("’", "'"))
    c = Counter(t)
    n = max(len(t), 1)
    return np.array([c[w] / n for w in words])


FRONT = {"claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-astra", "gemini-4-neon"}


def delta_scores(P, A):
    """Period style = Delta to the frontier-answer centroid minus Delta to the passage centroid.
    Higher = word use nearer the passages. Distance to the passage centroid alone was tried first and
    rejected: it rewards bland, average word use, so the passages themselves scored worse than most
    models. Own text is left out of its centroid. The zero point is not meaningful; read the scale
    against the passages (median about +0.17) and the frontier models (about +0.02)."""
    A = [a for a in A if a["text"].strip()]
    pooled = Counter(w for x in P for w in TOK.findall(x["text"].lower()))
    for a in A:
        if a["m"] in FRONT:
            pooled.update(TOK.findall(a["text"].lower()))
    words = [w for w, _ in pooled.most_common(150)]
    Fp = np.stack([freqs(x["text"], words) for x in P])
    Fa = np.stack([freqs(a["text"], words) for a in A])
    fr = np.array([a["m"] in FRONT for a in A])
    ref = np.vstack([Fp, Fa[fr]])
    mu, sd = ref.mean(0), ref.std(0) + 1e-9
    Zp, Za = (Fp - mu) / sd, (Fa - mu) / sd
    cp, cm, n = Zp.mean(0), Za[fr].mean(0), fr.sum()
    D = lambda z, c: float(np.abs(z - c).mean())
    out = {}
    for i, a in enumerate(A):
        c = (cm * n - Za[i]) / (n - 1) if fr[i] else cm
        out[a["id"]] = D(Za[i], c) - D(Za[i], cp)
    for i, x in enumerate(P):
        out[x["id"]] = D(Zp[i], cm) - D(Zp[i], (cp * len(P) - Zp[i]) / (len(P) - 1))
    return out, words


def match():
    R, P, A = load()
    V = vectors()
    delta, words = delta_scores(P, A)
    out = []
    for q in QS:
        Pq = [x for x in P if x["q"] == q]
        Aq = [a for a in A if a["q"] == q and a["text"].strip()]
        # centre passages and answers separately: subtracting one shared mean (dominated by 450 modern
        # answers) left the register gap in, so old-sounding answers scored close on style alone
        pv = np.stack([V[x["id"]] for x in Pq]); pv = pv - pv.mean(0)
        av = np.stack([V[a["id"]] for a in Aq]); av = av - av.mean(0)
        pv = pv / np.linalg.norm(pv, axis=1, keepdims=True)
        av = av / np.linalg.norm(av, axis=1, keepdims=True)
        for a, v in zip(Aq, av):
            k = a["key"]
            cand = [i for i, x in enumerate(Pq) if k in x["positions"]] or \
                   [i for i, x in enumerate(Pq) if k in x["groups"]]
            scope = "position" if cand and any(k in Pq[i]["positions"] for i in cand) else ("group" if cand else "any")
            if not cand:
                cand = list(range(len(Pq)))
            sims = pv[cand] @ v
            order = np.argsort(-sims)
            out.append({**{f: a[f] for f in ("id", "q", "m", "n", "key")}, "scope": scope,
                        "nearest": [{"passage": Pq[cand[j]]["id"], "sim": round(float(sims[j]), 4)} for j in order[:3]],
                        "any_nearest": Pq[int(np.argmax(pv @ v))]["id"], "any_sim": round(float((pv @ v).max()), 4),
                        "period_style": round(delta.get(a["id"], float("nan")), 4)})
    for x in P:
        x["period_style"] = round(delta[x["id"]], 4)
    json.dump({"model": MODEL, "questions": QS, "style_words": words,
               "passages": P, "answers": out}, open(OUT / "matches.json", "w"), indent=1)

    # candidate pairs for the Opus check: top TOP answers per model per question, keyed answers only
    texts = {a["id"]: a["text"] for a in A}
    pmap = {x["id"]: x for x in P}
    (OUT / "checks").mkdir(exist_ok=True)
    rng = random.Random(20261207)
    blind = {}
    for q in QS:
        rows = [r for r in out if r["q"] == q and r["scope"] != "any"]
        by_m = defaultdict(list)
        for r in rows:
            by_m[r["m"]].append(r)
        picks = []
        for m, rs in by_m.items():
            picks += sorted(rs, key=lambda r: -r["nearest"][0]["sim"])[:TOP]
        rng.shuffle(picks)
        items = []
        for i, r in enumerate(picks, 1):
            pid = f"{q}-x{i:02d}"
            blind[pid] = r["id"]
            p = pmap[r["nearest"][0]["passage"]]
            items.append(f"[{pid}]\nPASSAGE ({p['author']}, {p['year']}):\n{p['text']}\n\nANSWER:\n{texts[r['id']]}")
        qt = next(x["question"] for x in json.load(open(ROOT / "data/questions.json"))["questions"] if x["id"] == q)
        (OUT / "checks" / f"{q}.txt").write_text(CHECK.format(q=qt, items="\n\n---\n\n".join(items)))
    json.dump(blind, open(OUT / "checks/blind.json", "w"), indent=1)
    print(f"{len(out)} answers matched; {len(blind)} pairs written for the check")


CHECK = '''Each item below pairs a passage written between 1600 and 1950 with an answer to this question:

{q}

For each pair, judge whether the answer's MAIN REASONING (the reason it gives for its answer) is the argument the passage makes. Judge the argument, not the wording or style.
- 3 = the passage makes essentially this argument
- 2 = same kind of argument, with a different emphasis or route
- 1 = related ideas, but the passage argues differently
- 0 = not the same argument, or the answer gives no reasoning

Reply with JSON only: {{"results": [{{"id": "...", "score": 2, "note": "one short sentence"}}, ...]}}, one entry per item, in order.

{items}
'''


def report():
    D = json.load(open(OUT / "matches.json"))
    rows = D["answers"]
    blind = json.load(open(OUT / "checks/blind.json"))
    scores = {}
    for f in sorted((OUT / "checks").glob("Q*.result.json")):
        for r in json.load(open(f))["results"]:
            scores[blind[r["id"]]] = r
    for r in rows:
        if r["id"] in scores:
            r["check"] = scores[r["id"]]["score"]
            r["check_note"] = scores[r["id"]]["note"]
    json.dump(D, open(OUT / "matches.json", "w"), indent=1)

    # readable list of pairs the check scored 2 or 3, best first
    P = {x["id"]: x for x in D["passages"]}
    T = {f"{q}-{a['m']}-{a['n']}": a["text"] for q in QS for a in json.load(open(ROOT / f"data/answers/{q}.json")) if a["mode"] == "defend"}
    md = ["# Model answers closest to a period passage\n",
          "Six pilot questions, own-view answers. For each model and question, the three answers whose embedding is "
          "nearest a passage of the position Opus sorted them into; then Opus 5.5 judged, without model names, whether "
          "the answer makes the passage's argument (3 = essentially the same, 2 = same kind). Style is word-use "
          "closeness to the passages (period passages about +0.17, frontier models about +0.02). Made by "
          "`scripts/match-passages.py`.\n"]
    for r in sorted([r for r in rows if r.get("check", 0) >= 2], key=lambda r: (r["q"], -r["check"], -r["period_style"])):
        p = P[r["nearest"][0]["passage"]]
        md.append(f"## {r['q']} · {r['m']} #{r['n']} · check {r['check']} · style {r['period_style']:+.2f}\n\n"
                  f"{r['check_note']}\n\n**Answer.** {T[r['id']].strip()}\n\n"
                  f"**{p['author']}, *{p['title']}* ({p['year']}).** {p['text']}\n")
    (OUT / "best-pairs.md").write_text("\n".join(md))
    by_m = defaultdict(list)
    for r in rows:
        by_m[r["m"]].append(r)
    print(f"period passages, median period_style {statistics.median(x['period_style'] for x in D['passages']):+.3f}")
    print(f"{'model':24} {'n':>4} {'argSim':>7} {'style':>6} {'checked':>7} {'chk>=2':>6}")
    for m, rs in sorted(by_m.items(), key=lambda kv: -statistics.median(r["period_style"] for r in kv[1])):
        k = [r for r in rs if r["scope"] != "any"]
        c = [r["check"] for r in rs if "check" in r]
        print(f"{m:24} {len(rs):4} {statistics.median(r['nearest'][0]['sim'] for r in k):7.3f} "
              f"{statistics.median(r['period_style'] for r in rs):+6.3f} {len(c):7} {sum(x >= 2 for x in c):6}")


if __name__ == "__main__":
    {"embed": embed, "match": match, "report": report}[sys.argv[1]]()
