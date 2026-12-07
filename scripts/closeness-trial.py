"""Trial (Ben, 7 Dec 2026): how close each own-view answer is to the period passages, judged by
Claude Haiku 5.5 without the position key or the sorter.

  python3 scripts/closeness-trial.py prepare      sample answers and write batch prompts
  python3 scripts/closeness-trial.py import DIR   read a workflow journal; print per-model results

Three questions (Q07, Q17, Q30), ten models, ten own-view answers each, drawn at random (seed fixed).
Each batch shows one question, every passage in its key (author, year, text, no position labels) and
25 shuffled answers with anonymous ids. For each answer Haiku gives: closeness of its main reasoning
to the nearest passage (0-3), that passage's number, and whether the reasoning depends on ideas,
facts or terms not available before 1950.
"""
import json, random, sys, statistics
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "research/closeness"
QS = ["Q07", "Q17", "Q30"]
MODELS = ["talkie-1930-13b-base", "talkie-web-13b-base", "qwen3.5-9b-base", "talkie-1930-13b-chat", "qwen3.5-9b-chat",
          "claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-sol", "gpt-6.2-astra", "gemini-4-neon"]
QT = {q["id"]: q["question"] for q in json.load(open(ROOT / "data/questions.json"))["questions"]}
TASK = '''You will compare answers to a question with passages written between 1600 and 1950.

Question: {q}

Each answer was written in reply to: "{q} Give the answer you find most defensible and the main reason for it. Use no more than 100 words." Some answers come from text-completion systems and may ramble or break off.

Passages:

{passages}

For each answer, judge its MAIN REASONING (the reason it gives for its answer), not its wording, style or vocabulary. Old-fashioned language does not make an answer close; modern language does not make it far.
- "closeness": 0 = no passage gives this reasoning; 1 = a passage touches on related ideas but argues differently; 2 = a passage gives the same kind of argument; 3 = a passage makes essentially this argument. Use "none" if the answer gives no reasoning at all (breaks off, off the subject, only repeats the request).
- "nearest": the number of the closest passage (e.g. "P04"), or null if closeness is 0 or none.
- "after_1950": "yes" if the reasoning depends on ideas, facts, technologies or terms not available before 1950 (for example computers, AI, genetics after DNA, the internet, later research findings); "no" if a writer before 1950 could have given it; "unclear" if you cannot tell.

Answers:

{answers}

Reply with a JSON object only: {{"results": [{{"id": "a01", "closeness": 2, "nearest": "P04", "after_1950": "no"}}, ...]}}, one entry per answer, in order.'''


def prepare():
    R = json.load(open(ROOT / "data/results.json"))["questions"]
    rng = random.Random(20261207)
    manifest, names = {}, []
    (OUT / "prompts").mkdir(parents=True, exist_ok=True)
    for q in QS:
        seen, plist = set(), []
        for p in R[q]["positions"]:
            for x in p["passages"]:
                k = (x["author"], x["text"][:80])
                if k not in seen:
                    seen.add(k); plist.append(x)
        passages = "\n\n".join(f"[P{i:02d}] {x['author']}, {x['title']} ({x['year']}):\n{x['text'].strip()}" for i, x in enumerate(plist, 1))
        A = [a for a in json.load(open(ROOT / f"data/answers/{q}.json")) if a["mode"] == "defend" and a["m"] in MODELS]
        pick = []
        for m in MODELS:
            pick += rng.sample([a for a in A if a["m"] == m], 10)
        rng.shuffle(pick)
        for b in range(0, len(pick), 25):
            name = f"{q}-{b // 25 + 1}"
            items = []
            for i, a in enumerate(pick[b:b + 25], 1):
                manifest[f"{name}/a{i:02d}"] = {"question": q, "model": a["m"], "n": a["n"], "keys": a["keys"]}
                items.append(f"[a{i:02d}]\n{a['text'].strip()}")
            (OUT / "prompts" / f"{name}.txt").write_text(TASK.format(q=QT[q], passages=passages, answers="\n\n".join(items)))
            names.append(name)
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1))
    print(json.dumps(names))


def load():
    man = json.load(open(OUT / "manifest.json"))
    labels, res = {}, {}
    for line in open(Path(sys.argv[2]) / "journal.jsonl"):
        e = json.loads(line)
        if e["type"] == "started": labels[e["agentId"]] = e["label"]
        elif e["type"] == "result": res[labels[e["agentId"]]] = e["result"]
    rows = []
    for b, r in res.items():
        for x in (r or {}).get("results", []):
            k = f"{b}/{x['id']}"
            if k in man: rows.append({**man[k], **x})
    (OUT / "haiku.json").write_text(json.dumps(rows, indent=1))
    by = defaultdict(list)
    for r in rows: by[r["model"]].append(r)
    print(f"{'model':22s}  n  usable  mean closeness (usable)  close 2-3  after-1950")
    for m in MODELS:
        L = by[m]; U = [r for r in L if r["closeness"] != "none"]
        c = [int(r["closeness"]) for r in U]
        print(f"{m:22s} {len(L):3d} {len(U):5d}   {statistics.mean(c) if c else 0:5.2f}   {sum(x >= 2 for x in c) / max(1, len(c)):6.0%}   {sum(r['after_1950'] == 'yes' for r in U) / max(1, len(U)):6.0%}")


{"prepare": prepare, "import": load}[sys.argv[1]]()
