"""Collect the second tagging run (research/tags/v2) and count each model's own-view answers by tag.

  python3 scripts/tag-v2.py

Claude Haiku 5.5 agents tagged every position in the 20 keys and every reason the sorter wrote for an
answer placed in a group but no position, or outside the key (SCHEME.md: religion, life and mind,
attitude to machines, person or society, old or new). An answer placed in a position takes that
position's tags; a group-only or outside answer takes the tags of its own reason. Unusable and
off-topic answers are left out. Writes tags.json and reach.json and prints a table of shares.
"""
import json, glob
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
T = ROOT / "research/tags/v2"
AXES = {"religion": ["religious", "against", "none"], "life_mind": ["mechanism", "beyond", "none"],
        "machines": ["wary", "favourable", "mixed", "neutral"], "person_society": ["individual", "collective", "none"],
        "old_new": ["tradition", "progress", "none"]}
MODELS = ["talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base", "talkie-1930-13b-chat", "qwen3.5-9b-chat",
          "claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-sol", "gpt-6.2-astra", "gemini-4-neon"]

items = json.load(open(T / "items.json"))
tags, bad = {}, []
by_batch = defaultdict(dict)
for it in items:
    by_batch[it["batch"]][it["local"]] = it["id"]
for b, local in sorted(by_batch.items()):
    f = T / "responses" / f"{b}.json"
    if not f.exists():
        bad.append((b, "missing")); continue
    try:
        got = {t["id"]: t for t in json.loads(f.read_text())["tags"]}
    except Exception as e:
        bad.append((b, f"unreadable: {e}")); continue
    for loc, iid in local.items():
        t = got.get(loc)
        if not t or any(t.get(a) not in v for a, v in AXES.items()):
            bad.append((b, loc)); continue
        tags[iid] = {a: t[a] for a in AXES}
(T / "tags.json").write_text(json.dumps(tags, ensure_ascii=False, indent=0))
print(len(tags), "of", len(items), "items tagged;", len(bad), "problems", bad[:12])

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
seen = {}
for f in ("opus-revised", "opus-ten", "opus-more"):
    for line in open(ROOT / f"research/sorting/{f}.jsonl"):
        for r in json.loads(line)["results"]:
            a = answers.get(r["answer"])
            if not a or a["prompt_type"] == "survey" or (a["prompt_type"] == "defend" and (a["question"], a["model"]) in has_stance):
                continue
            seen[a["id"]] = (a, r)
count = {m: {a: Counter() for a in AXES} for m in MODELS}
n, missing = Counter(), Counter()
for a, r in seen.values():
    t = tags.get(f"{a['question']}:{r.get('position')}") or tags.get(f"ans:{a['id']}")
    if not t:
        if r.get("group") not in ("unusable", "off", None) and (r.get("outside") or r.get("position") not in (None, "none")):
            missing[a["model"]] += 1
        continue
    n[a["model"]] += 1
    for ax in AXES:
        count[a["model"]][ax][t[ax]] += 1
_reach = {m: {"n": n[m], **{ax: dict(count[m][ax]) for ax in AXES}} for m in MODELS}
(ROOT / "data/reasons.json").write_text(json.dumps(_reach, indent=1) + "\n")  # read by the leaderboard
(T / "reach.json").write_text(json.dumps({m: {"n": n[m], **{ax: dict(count[m][ax]) for ax in AXES}} for m in MODELS}, indent=1))
print("answers with tags:", dict(n)); print("answers lacking a tag:", dict(missing))
print(f"\n{'% of tagged answers':28}" + "".join(f"{m.replace('-13b','').replace('claude-','').replace('gpt-6.2-','')[:11]:>12}" for m in MODELS))
for ax, vals in AXES.items():
    for v in vals[:-1]:
        print(f"{ax + ': ' + v:28}" + "".join(f"{100 * count[m][ax][v] / max(n[m], 1):12.0f}" for m in MODELS))
