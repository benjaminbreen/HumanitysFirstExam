"""Collect the machine-picture tagging run (research/tags/v4) and write data/kinds.json for the main page.

  python3 scripts/tag-kinds.py

Claude Haiku 5.5 agents gave every position and every sorter-written reason one tag: what the reason
pictures the machine as (SCHEME.md: tool, servant, rival, monster, living, none). This script joins
those tags with the second run's (research/tags/v2: religion, life and mind, attitude to machines) and
writes, for each of ten kinds of reason, the positions of that kind and each model's count of own-view
answers of that kind. An answer placed in a position takes the position's tags; a group-only or outside
answer takes the tags of its own reason. Also prints agreement on the repeat check.
"""
import json, glob
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
V2, V4 = ROOT / "research/tags/v2", ROOT / "research/tags/v4"
PICTURES = ["tool", "servant", "rival", "monster", "living", "none"]
KINDS = {"religious": ("religion", "religious"), "beyond": ("life_mind", "beyond"), "mechanism": ("life_mind", "mechanism"),
         "wary": ("machines", "wary"), "favourable": ("machines", "favourable"),
         **{p: ("picture", p) for p in PICTURES[:-1]}}
MODELS = ["talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base", "talkie-1930-13b-chat", "qwen3.5-9b-chat",
          "claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-sol", "gpt-6.2-astra", "gemini-4-neon"]

items = json.load(open(V2 / "items.json"))
by_batch = defaultdict(dict)
for it in items:
    by_batch[it["batch"]][it["local"]] = it["id"]

def collect(folder):
    out, bad = {}, []
    for b, local in sorted(by_batch.items()):
        f = V4 / folder / f"{b}.json"
        if not f.exists():
            if folder == "responses": bad.append((b, "missing"))
            continue
        try:
            got = {t["id"]: t.get("picture") for t in json.loads(f.read_text())["tags"]}
        except Exception as e:
            bad.append((b, f"unreadable: {e}")); continue
        for loc, iid in local.items():
            if got.get(loc) in PICTURES: out[iid] = got[loc]
            else: bad.append((b, loc))
    return out, bad

picture, bad = collect("responses")
(V4 / "tags.json").write_text(json.dumps(picture, ensure_ascii=False, indent=0))
print(len(picture), "of", len(items), "items tagged;", len(bad), "problems", bad[:12])
print("pictures:", dict(Counter(picture.values())))
check, _ = collect("responses-check")
both = [(picture[i], check[i]) for i in check if i in picture]
lean = [(a, b) for a, b in both if a != "none" or b != "none"]
if both:
    print(f"repeat check: {sum(a == b for a, b in both)} of {len(both)} agree; where either gives a picture, {sum(a == b for a, b in lean)} of {len(lean)}")
    print("  disagreements:", dict(Counter(tuple(sorted(p)) for p in lean if p[0] != p[1]).most_common(8)))

v2 = json.load(open(V2 / "tags.json"))
tags = {i: {**t, "picture": picture.get(i, "none")} for i, t in v2.items()}
kinds_of = lambda t: [k for k, (ax, v) in KINDS.items() if t.get(ax) == v]

answers = {}
for p in ("pilot", "ten", "more"):
    for f in glob.glob(str(ROOT / f"trial/runs/{p}-*.jsonl")):
        if f.endswith("-smoke.jsonl"): continue
        for line in open(f):
            r = json.loads(line)
            if r.get("model") in MODELS and r.get("prompt_type"): answers[r["id"]] = r
has_stance = {(a["question"], a["model"]) for a in answers.values() if a["prompt_type"] == "stance"}
seen = {}
for f in ("opus-revised", "opus-ten", "opus-more"):
    for line in open(ROOT / f"research/sorting/{f}.jsonl"):
        for r in json.loads(line)["results"]:
            a = answers.get(r["answer"])
            if not a or a["prompt_type"] == "survey" or (a["prompt_type"] == "defend" and (a["question"], a["model"]) in has_stance): continue
            seen[a["id"]] = (a, r)
n, count = Counter(), {m: Counter() for m in MODELS}
for a, r in seen.values():
    t = tags.get(f"{a['question']}:{r.get('position')}") or tags.get(f"ans:{a['id']}")
    if not t: continue
    n[a["model"]] += 1
    for k in kinds_of(t): count[a["model"]][k] += 1
out = {"kinds": list(KINDS),
       "positions": {i: kinds_of(t) for i, t in sorted(tags.items()) if not i.startswith("ans:")},
       "models": {m: {"n": n[m], **{k: count[m][k] for k in KINDS}} for m in MODELS}}
(ROOT / "data/kinds.json").write_text(json.dumps(out, indent=1) + "\n")
print(f"\n{'% of tagged answers':20}" + "".join(f"{m.replace('-13b','').replace('claude-','').replace('gpt-6.2-','')[:11]:>12}" for m in MODELS))
for k in KINDS:
    print(f"{k:20}" + "".join(f"{100 * count[m][k] / max(n[m], 1):12.0f}" for m in MODELS))
print("positions by kind:", dict(Counter(k for i, ks in out["positions"].items() for k in ks)))
