"""Per model: its own-view answers placed on the four scored scales (research/tags/scores-v1.json).

Each answer takes the scores of the position it was sorted into, or of the reason the sorter wrote
for it (group-only and outside answers). Unusable answers are left out. Prints, per model and scale,
the mean, the standard deviation (spread), and the share of answers away from 0; writes
research/tags/score-points-v1.json (per model, a list of score tuples) for charts.
"""
import json, glob, statistics, sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = ROOT / "research/tags"
S = json.load(open(T / "scores-v1.json"))
items = {i["id"]: i for i in json.load(open(T / "items.json"))}
SC = ["religious_secular", "individual_collective", "tradition_progress", "wary_favourable"]
MODELS = ["talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base", "talkie-1930-13b-chat", "qwen3.5-9b-chat",
          "claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-sol", "gpt-6.2-astra", "gemini-4-neon"]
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
pts = defaultdict(list)
for f in ("opus-revised", "opus-ten", "opus-more"):
    for line in open(ROOT / f"research/sorting/{f}.jsonl"):
        for r in json.loads(line)["results"]:
            a = answers.get(r["answer"])
            if not a or a["prompt_type"] == "survey" or (a["prompt_type"] == "defend" and (a["question"], a["model"]) in has_stance):
                continue
            q, p = a["question"], r.get("position")
            key = f"{q}:{p}" if p not in (None, "none") and f"{q}:{p}" in items else f"ans:{a['id']}"
            s = S.get(key)
            if s:
                pts[a["model"]].append([s[k] for k in SC] + [q])
print("model".ljust(22), "  n  ", "  ".join(f"{k[:18]:>26}" for k in SC))
print(" " * 29, "  ".join(f"{'mean   sd   nonzero':>26}" for _ in SC))
for m in MODELS:
    P = pts[m]
    row = []
    for i in range(4):
        v = [x[i] for x in P]
        row.append(f"{statistics.mean(v):+6.2f} {statistics.pstdev(v):5.2f} {sum(x != 0 for x in v) / len(v):6.0%}")
    print(m[:22].ljust(22), f"{len(P):5d}", "  ".join(f"{r:>26}" for r in row))
(T / "score-points-v1.json").write_text(json.dumps({"scales": SC, "points": pts}))
