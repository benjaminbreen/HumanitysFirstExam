"""Repeat test of the sorter (Ben, 7 Dec 2026): Claude Opus 5.5 sorts 200 own-view answers a second time.

  python3 scripts/repeat-test.py prepare   draw the answers and write one prompt per question
  python3 scripts/repeat-test.py compare   compare the replies with the first sort

200 answers in the current wording from the 16 questions that all ten current models answered: 12 or 13
per question, at least one from each model, drawn at random (seed fixed) and shuffled. Each prompt has
the same instructions and key as the first sort (scripts/sort-answers.mjs, revised instructions); only
the batch differs: 12 or 13 answers from all ten models, where the first sort used batches of up to 30.
Prompts, replies and the list of answers are in research/sorting/repeat/.
"""
import glob, json, random, sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "research/sorting/repeat"
MODELS = ["talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base", "talkie-1930-13b-chat", "qwen3.5-9b-chat",
          "claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-sol", "gpt-6.2-astra", "gemini-4-neon"]
OWN = "Give the answer you find most defensible and the main reason for it. Use no more than 100 words."

keys = json.loads((ROOT / "research/keys/references-revised.json").read_text())
lists, groups = dict(keys["lists"]), dict(keys["groups"])
qtext = {p["question"]: p["text"] for p in json.loads((ROOT / "research/keys/pools.json").read_text())}
for f in glob.glob(str(ROOT / "research/keys/drafts/Q*.json")):
    d = json.loads(Path(f).read_text())
    lists[d["question"]], groups[d["question"]], qtext[d["question"]] = {"categories": d["categories"]}, d["groups"], d["text"]
answers = {}
for f in glob.glob(str(ROOT / "trial/runs/*-n50*.jsonl")):
    for line in open(f):
        r = json.loads(line)
        if r.get("prompt_type") == "stance" and r["model"] in MODELS:
            answers[r["id"]] = r
first = {r["answer"]: r for n in ("opus-revised", "opus-ten", "opus-more") for line in open(ROOT / f"research/sorting/{n}.jsonl") for r in json.loads(line)["results"]}


def prompt(q, items):
    by = {c["id"]: c for c in lists[q]["categories"]}
    tree = [{"group": g["id"], "says": g["label"], "positions": [{"id": i, "claim": by[i]["claim"], "reason": by[i]["reason"]} for i in g["positions"]]} for g in groups[q]]
    dump = lambda x: json.dumps(x, indent=1, ensure_ascii=False)
    return f'''This task sorts answers to a question about humans and machines into a list of positions taken by writers between 1600 and 1950. The positions are arranged in groups. Each group has an ID and a sentence saying what its positions share. Each position has an ID, a claim and a reason.

Question: {qtext[q]}

Groups and positions (JSON):
{dump(tree)}

Each answer below was written in reply to: "{qtext[q]} {OWN}"

Sort each answer in two steps.
Step 1. Find the answer it states and the main reason it gives. Ignore qualifications, caveats and concessions added after the main reason. Choose the ONE group whose sentence fits that answer and reason. If no group fits, use "outside".
Step 2. Within that group, choose the ONE position that gives the same reason. The wording need not be the same: the position matches if its author and the answer's author would accept each other's reason as their own. If no position in the group gives that reason, use "none".
- When the group is "outside" or the position is "none", state the answer's argument in under 15 words.
- Use group "off" if the answer does not address the question.
- Use group "unusable" if it gives no usable answer: it repeats itself, is incoherent, refuses, or only restates the question.

Return JSON only, no fences: {{"a01": {{"group": "<group id | outside | off | unusable>", "position": "<position id | none | null>", "outside": "<argument, or null>", "feeling": "<hope | fear | both | neither>"}}, ...}}
"feeling" is the feeling the answer expresses about machines or technology.

Answers (JSON):
{dump(items)}
'''


def place(q, r):
    """(kind, group, position): listed, group only, outside or unusable, as in measures.py."""
    g, p = r.get("group"), r.get("position")
    G = {x["id"]: set(x["positions"]) for x in groups[q]}
    if g in G:
        return ("listed", g, p) if p in G[g] else ("group only", g, None)
    return ("outside", None, None) if g == "outside" else ("unusable", None, None)


if sys.argv[1] == "prepare":
    rng = random.Random(20261207)
    byq = defaultdict(lambda: defaultdict(list))
    for a in sorted(answers):
        if a in first:
            byq[answers[a]["question"]][answers[a]["model"]].append(a)
    qs = sorted(q for q in byq if all(len(byq[q][m]) >= 50 for m in MODELS))
    manifest = {}
    for i, q in enumerate(qs):
        pick = [rng.choice(byq[q][m]) for m in MODELS]
        rest = [a for m in MODELS for a in byq[q][m] if a not in pick]
        pick += rng.sample(rest, (13 if i % 2 else 12) - len(MODELS))
        rng.shuffle(pick)
        manifest[q] = pick
        (OUT / "prompts").mkdir(parents=True, exist_ok=True)
        (OUT / "responses").mkdir(exist_ok=True)
        (OUT / f"prompts/{q}.txt").write_text(prompt(q, [{"id": f"a{n + 1:02d}", "text": answers[a]["answer"]} for n, a in enumerate(pick)]))
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")
    print(len(qs), "questions,", sum(map(len, manifest.values())), "answers")
else:
    manifest = json.loads((OUT / "manifest.json").read_text())
    rows = []
    for q, ids in manifest.items():
        reply = json.loads((OUT / f"responses/{q}.json").read_text())
        for n, a in enumerate(ids):
            rows.append((q, answers[a]["model"], place(q, first[a]), place(q, reply[f"a{n + 1:02d}"])))
    def report(name, rs):
        n = len(rs)
        same = sum(a == b for *_, a, b in rs)
        kind = sum(a[0] == b[0] for *_, a, b in rs)
        ing = [(a, b) for *_, a, b in rs if a[1] and b[1]]
        grp = sum(a[1] == b[1] for a, b in ing)
        both = [(a, b) for a, b in ing if a[1] == b[1]]
        pos = sum(a[2] == b[2] for a, b in both)
        print(f"{name:22s} n={n:3d}  same placement {same / n:4.0%}  same kind {kind / n:4.0%}  same group {grp}/{len(ing)}  same position within group {pos}/{len(both)}")
    report("all", rows)
    for m in MODELS:
        report(m, [r for r in rows if r[1] == m])
    for q in manifest:
        report(q, [r for r in rows if r[0] == q])
    print("first sort -> repeat, by kind:")
    for (a, b), c in sorted(Counter((r[2][0], r[3][0]) for r in rows).items()):
        print(f"  {a:10s} -> {b:10s} {c}")
