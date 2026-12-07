"""Per model: how its own-view answers divide across the reason tags (research/tags/tags-v1.json).

Each own-view answer is taken where Opus 5.5 sorted it: a position in the key takes that position's
tags; a group-only or outside answer takes the tags of the reason the sorter wrote for it. Unusable
and off-topic answers are left out. An answer with two domains counts half in each.
Writes research/tags/reach-v1.json and prints a table.
"""
import json, glob, math, sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = ROOT / "research/tags"
tags = json.load(open(T / "tags-v1.json"))
items = {i["id"]: i for i in json.load(open(T / "items.json"))}
MODELS = ["talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base", "talkie-1930-13b-chat", "qwen3.5-9b-chat",
          "claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-sol", "gpt-6.2-astra", "gemini-4-neon"]
QSET = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else None
answers = {}
for p in ("pilot", "ten", "more"):
    for f in glob.glob(str(ROOT / f"trial/runs/{p}-*.jsonl")):
        if f.endswith("-smoke.jsonl"):
            continue
        for line in open(f):
            r = json.loads(line)
            if r.get("model") in MODELS and r.get("prompt_type"):
                answers[r["id"]] = r
has_stance = {(a["question"], a["model"]) for a in answers.values() if a["prompt_type"] == "stance"}
dom = defaultdict(Counter)            # model -> domain -> weight
pt = defaultdict(lambda: defaultdict(Counter))  # model -> domain -> point -> weight
mach = defaultdict(Counter)
n = Counter()
for f in ("opus-revised", "opus-ten", "opus-more"):
    for line in open(ROOT / f"research/sorting/{f}.jsonl"):
        for r in json.loads(line)["results"]:
            a = answers.get(r["answer"])
            if not a or a["prompt_type"] == "survey" or (a["prompt_type"] == "defend" and (a["question"], a["model"]) in has_stance):
                continue
            if QSET and a["question"] not in QSET:
                continue
            q, g, p = a["question"], r.get("group"), r.get("position")
            key = f"{q}:{p}" if p not in (None, "none") and f"{q}:{p}" in items else f"ans:{a['id']}"
            t = tags.get(key)
            if not t:
                continue
            m = a["model"]; n[m] += 1
            ds = t["domains"] or [{"domain": "other", "point": "other"}]
            for d in ds:
                dom[m][d["domain"]] += 1 / len(ds)
                pt[m][d["domain"]][d["point"]] += 1 / len(ds)
            mach[m][t["machines"]] += 1
eff = lambda c: math.exp(-sum(v / sum(c.values()) * math.log(v / sum(c.values())) for v in c.values() if v)) if sum(c.values()) else 0
out = {}
DOMS = ["theological", "metaphysical", "moral", "economic", "political", "psychological", "practical", "conceptual", "other"]
print("model".ljust(22), "n".rjust(4), " ".join(d[:6].rjust(6) for d in DOMS), " domSpread  machines(fav/wary/mixed/neut)")
for m in MODELS:
    tot = n[m]
    if not tot:
        continue
    print(m[:22].ljust(22), str(tot).rjust(4), " ".join(f"{dom[m][d] / tot:6.0%}" for d in DOMS), f"  {eff(dom[m]):5.2f}",
          "  ", "/".join(f"{mach[m][k] / tot:.0%}" for k in ("favourable", "wary", "mixed", "neutral")))
    out[m] = {"n": tot, "domains": {d: round(dom[m][d], 1) for d in DOMS}, "points": {d: {k: round(v, 1) for k, v in pt[m][d].items()} for d in DOMS},
              "machines": dict(mach[m])}
print("\nPoints within domain (share of that model's answers in the domain):")
for d in ["theological", "metaphysical", "moral", "economic", "political", "psychological"]:
    print(f"\n{d}")
    pts = sorted({k for m in MODELS for k in pt[m][d]})
    for m in MODELS:
        tot = sum(pt[m][d].values())
        if tot:
            print(f"  {m[:22]:22s} n={tot:6.1f} reach {sum(1 for k in pts if pt[m][d][k] >= 1)}/{len(pts)} spread {eff(pt[m][d]):.2f} | " + "  ".join(f"{k[:14]} {pt[m][d][k] / tot:.0%}" for k in pts))
(T / "reach-v1.json").write_text(json.dumps(out, indent=1))
