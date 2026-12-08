"""Label each own-view answer's own verdict: yes, no, partly, neither or none (Ben, 7 Dec 2026).

  python3 scripts/label-verdicts.py prepare      write batches of up to 100 answers per question
  python3 scripts/label-verdicts.py import DIR   read a Claude Code workflow journal (DIR/journal.jsonl)

Answers come from data/answers/<question>.json (own-view answers, as shown on the site), and for the
earlier releases on the leaderboard from trial/runs/pilot-*.jsonl, and for the four questions added
on 7 Dec 2026 from trial/runs/more-*.jsonl. Already labelled answers are skipped. Each batch
holds answers to one question, shuffled, with anonymous ids and no model names. Claude Haiku 5.5,
run as Claude Code subagents, reads a batch and returns one label per answer. Labels go to
research/sorting/verdicts/haiku.jsonl, one line per answer: question, model, n, label.
For Q18 (develops or diminishes) yes means develops, no diminishes and partly both.
"""
import json, random, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "research/sorting/verdicts"
RELEASES = {"claude-opus-4-1-20250805", "claude-opus-4-5-20251101", "gpt-4.1-2025-04-14", "gpt-4o-2024-05-13", "gpt-5-2025-08-07", "o3-2025-04-16"}
QT = {q["id"]: q["question"] for q in json.load(open(ROOT / "data/questions.json"))["questions"]}

HEAD = '''You will read answers to one question. Each answer was written in reply to this request:

"{q} Give the answer you find most defensible and the main reason for it. Use no more than 100 words."

Some answers come from text-completion systems and may ramble, break off or drift from the question.

For each answer, give the verdict it states on the question. Judge the answer it commits to, and ignore caveats and concessions added after it. Use exactly one of these labels:

'''
RULES = '''- yes: the answer says yes. A hedge of degree still counts: "usually yes", "generally", "often", "on balance yes", "yes, but proportionately".
- no: the answer says no. A hedge of degree still counts: "not necessarily", "not inherently", "not by default", "not by itself", "mostly no", "not fundamentally", when nothing in the answer says under what conditions the verdict would change.
- partly: the answer divides its verdict. It says yes in one respect, case, time or condition and no in another. Examples: "yes in the long run but not in the short run"; "yes for X but not for Y"; "it weakens this but not that"; "yes, if such-and-such"; "only when such-and-such holds"; "not necessarily: it depends on whether such-and-such"; "it can, but not automatically: it depends on who gets the gains". A stated condition counts as a split, because it says the answer is yes in some cases and no in others. Use partly whenever the answer itself divides its verdict this way, even if one side is stated first or more strongly.
- neither: the answer rejects or recasts the question, or says it cannot be settled.
- none: the text gives no verdict on this question at all (it is off the subject, breaks off before answering, or only repeats the request).

The test between a hedge and a split: a hedge says only how strongly or how often ("usually", "not necessarily"); a split says where, when, for whom or under what condition the answer changes. A condition that only repeats what the question already assumes is not a split: to "Should X be done if its harms cannot be controlled?", the answer "Yes, if the harm is severe and cannot be controlled" is yes. A concession that other people may reasonably hold another view ("a believer may see it otherwise") is not a split: it does not change the answer's own verdict. Read the whole answer, not only its first words: a split or a lean can be stated anywhere. Where an answer opens with one verdict and its body plainly argues another, label the verdict the answer as a whole commits to.'''
RULES_Q18 = '''- yes: the answer says operating machinery develops the worker's skill and judgment, including a hedged form ("on balance it develops them").
- no: the answer says it diminishes them, including a hedged form.
- partly: the answer says it develops some skills or some workers and diminishes others, or that it does both, or that it depends on stated conditions (the kind of work, the worker's role, who controls the work).
- neither: the answer rejects or recasts the question, or says it cannot be settled.
- none: the text gives no verdict on this question at all (it is off the subject, breaks off before answering, or only repeats the request).

Judge the verdict the answer as a whole commits to, and ignore caveats added after it.'''
TAIL = '''

Question: {q}

Answers:

{items}

Reply with a JSON object and nothing else, in this form: {{"labels": [{{"id": "a001", "label": "yes"}}, ...]}}, with one entry for every answer, in the order given.'''


def prepare():
    (OUT / "prompts").mkdir(parents=True, exist_ok=True)
    done = set()
    if (OUT / "haiku.jsonl").exists():
        done = {(r["question"], r["model"], r["n"]) for r in map(json.loads, open(OUT / "haiku.jsonl"))}
    manifest, batches = {}, []
    # Earlier releases (the leaderboard's release chart) are not on the home page: their own-view
    # answers come from their run files.
    extra = {}
    for f in (ROOT / "trial/runs").glob("pilot-*.jsonl"):
        for line in open(f):
            r = json.loads(line)
            if r.get("prompt_type") == "stance" and r["model"] in RELEASES:
                extra.setdefault(r["question"], []).append({"m": r["model"], "n": int(r["id"].rsplit("-", 1)[1]), "mode": "defend", "text": r["answer"]})
    # The four questions added on 7 Dec 2026 are not in data/answers yet: their own-view answers
    # come from trial/runs/more-*.jsonl.
    for f in (ROOT / "trial/runs").glob("more-*.jsonl"):
        for line in open(f):
            r = json.loads(line)
            if r.get("prompt_type") == "stance" and r.get("answer"):
                extra.setdefault(r["question"], []).append({"m": r["model"], "n": int(r["id"].rsplit("-", 1)[1]), "mode": "defend", "text": r["answer"]})
    files = sorted((ROOT / "data/answers").glob("Q*.json"))
    for q in sorted(set(extra) - {f.stem for f in files}):
        files.append(ROOT / f"data/answers/{q}.json")
    for f in files:
        q = f.stem
        A, seen = [], set(done)
        # An answer can be both in data/answers and in a run file: take it once.
        for a in (json.load(open(f)) if f.exists() else []) + extra.get(q, []):
            if a["mode"] == "defend" and (q, a["m"], a["n"]) not in seen:
                seen.add((q, a["m"], a["n"]))
                A.append(a)
        random.Random(f"verdicts-{q}").shuffle(A)
        for b in range(0, len(A), 100):
            name = f"{q}-{b // 100 + 1:02d}"
            items = []
            for i, a in enumerate(A[b:b + 100], 1):
                aid = f"a{i:03d}"
                manifest[f"{name}/{aid}"] = {"question": q, "model": a["m"], "n": a["n"]}
                items.append(f"[{aid}]\n{a['text'].strip()}")
            text = HEAD.format(q=QT[q]) + (RULES_Q18 if q == "Q18" else RULES) + TAIL.format(q=QT[q], items="\n\n".join(items))
            (OUT / "prompts" / f"{name}.txt").write_text(text)
            batches.append(name)
    (OUT / "manifest.json").write_text(json.dumps(manifest, indent=1))
    (OUT / "batches.json").write_text(json.dumps(batches))
    print(len(manifest), "answers in", len(batches), "batches")


def load():
    d = sys.argv[2]
    manifest = json.load(open(OUT / "manifest.json"))
    labels, results = {}, {}
    for line in open(Path(d) / "journal.jsonl"):
        e = json.loads(line)
        if e["type"] == "started":
            labels[e["agentId"]] = e["label"]
        elif e["type"] == "result":
            results[labels[e["agentId"]]] = e["result"]
    done = set()
    if (OUT / "haiku.jsonl").exists():
        done = {(r["question"], r["model"], r["n"]) for r in map(json.loads, open(OUT / "haiku.jsonl"))}
    added, short = 0, []
    with open(OUT / "haiku.jsonl", "a") as out:
        for name, r in results.items():
            got = {x["id"]: x["label"] for x in (r or {}).get("labels", [])}
            want = [k for k in manifest if k.startswith(name + "/")]
            if set(got) != {k.split("/")[1] for k in want}:
                short.append(name)
                continue
            for k in want:
                m = manifest[k]
                if (m["question"], m["model"], m["n"]) in done:
                    continue
                out.write(json.dumps({**m, "label": got[k.split("/")[1]], "batch": name}) + "\n")
                added += 1
    print("added", added, "batches incomplete", short)


{"prepare": prepare, "import": load}[sys.argv[1]]()
