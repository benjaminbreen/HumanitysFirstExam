"""Tag positions and models' own reasons by kind of reason (analyst-made categories, v1, 7 Dec 2026).

  python3 scripts/tag-positions.py prepare      write research/tags/items.json and batch prompts
  python3 scripts/tag-positions.py import DIR   read a Claude Code workflow journal into research/tags/tags-v1.json
  python3 scripts/tag-positions.py scores DIR   the same for the scored pass (SCALES.md, prompts-scales/) into scores-v1.json

Items are (a) every position in the 20 keys, and (b) every own-view answer that Opus 5.5 placed in a
group but no position ("group only") or outside the key, by the reason the sorter wrote for it.
(b) is needed because the keys hold period positions only: without it, models whose reasons are
modern would have no place on the axes. Taggers see the question and the claim and reason, never
which model gave an answer or how many did.
"""
import json, glob, random, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "research/tags"
QT = {q["id"]: q["question"] for q in json.load(open(ROOT / "data/questions.json"))["questions"]}
MODELS = {"claude-opus-5-5", "claude-fable-5-2", "gpt-6.2-sol", "gpt-6.2-astra", "gemini-4-neon",
          "talkie-1930-13b-base", "talkie-1930-13b-chat", "talkie-web-13b-base", "qwen3.5-9b-base", "qwen3.5-9b-chat"}
SCHEME = (OUT / "SCHEME.md").read_text() if (OUT / "SCHEME.md").exists() else ""


def keys():
    rev = json.load(open(ROOT / "research/keys/references-revised.json"))
    K = {q: {"cats": l["categories"], "groups": rev["groups"][q]} for q, l in rev["lists"].items()}
    for f in sorted(glob.glob(str(ROOT / "research/keys/drafts/Q*.json"))):
        d = json.load(open(f))
        K[d["question"]] = {"cats": d["categories"], "groups": d["groups"]}
    return K


def prepare():
    K = keys()
    items = []
    for q, k in sorted(K.items()):
        for c in k["cats"]:
            items.append({"id": f"{q}:{c['id']}", "kind": "position", "question": q, "claim": c["claim"], "reason": c.get("reason", "")})
    answers = {}
    for f in [g for p in ("pilot", "ten", "more") for g in glob.glob(str(ROOT / f"trial/runs/{p}-*.jsonl")) if not g.endswith("-smoke.jsonl")]:
        for line in open(f):
            r = json.loads(line)
            if r.get("model") in MODELS and r.get("prompt_type"):
                answers[r["id"]] = r
    has_stance = {(a["question"], a["model"]) for a in answers.values() if a["prompt_type"] == "stance"}
    glabel = {q: {g["id"]: g["label"] for g in k["groups"]} for q, k in K.items()}
    for f in ("opus-revised", "opus-ten", "opus-more"):
        for line in open(ROOT / f"research/sorting/{f}.jsonl"):
            for r in json.loads(line)["results"]:
                a = answers.get(r["answer"])
                if not a or a["prompt_type"] == "survey" or (a["prompt_type"] == "defend" and (a["question"], a["model"]) in has_stance):
                    continue
                g, p, why = r.get("group"), r.get("position"), r.get("outside")
                q = a["question"]
                if not why or (g in glabel.get(q, {}) and p not in (None, "none")) or g not in set(glabel.get(q, {})) | {"outside"}:
                    continue
                items.append({"id": f"ans:{a['id']}", "kind": "group only" if g != "outside" else "outside", "question": q,
                              "claim": glabel[q][g] if g != "outside" else "", "reason": why})
    (OUT / "items.json").write_text(json.dumps(items, ensure_ascii=False, indent=1))
    rng = random.Random(20261207)
    order = items[:]
    rng.shuffle(order)
    (OUT / "prompts").mkdir(exist_ok=True)
    names = []
    for b in range(0, len(order), 60):
        name = f"b{b // 60 + 1:03d}"
        lines = []
        for i, it in enumerate(order[b:b + 60], 1):
            it["batch"], it["local"] = name, f"t{i:02d}"
            claim = f"Answer: {it['claim']}\n" if it["claim"] else ""
            lines.append(f"[t{i:02d}] Question: {QT[it['question']]}\n{claim}Reason: {it['reason']}")
        (OUT / "prompts" / f"{name}.txt").write_text(SCHEME + "\n\nItems:\n\n" + "\n\n".join(lines) + "\n")
        names.append(name)
    (OUT / "items.json").write_text(json.dumps(items, ensure_ascii=False, indent=1))
    (OUT / "batches.json").write_text(json.dumps(names))
    from collections import Counter
    print(len(items), "items", Counter(i["kind"] for i in items), len(names), "batches")


def load(key="tags", out="tags-v1.json"):
    items = json.load(open(OUT / "items.json"))
    by = {(i["batch"], i["local"]): i for i in items}
    labels, res = {}, {}
    for line in open(Path(sys.argv[2]) / "journal.jsonl"):
        e = json.loads(line)
        if e["type"] == "started":
            labels[e["agentId"]] = e["label"]
        elif e["type"] == "result":
            res[labels[e["agentId"]]] = e["result"]
    tags, bad = {}, []
    for b, r in res.items():
        got = {t["id"]: t for t in (r or {}).get(key, [])}
        want = [k for k in by if k[0] == b]
        if {k[1] for k in want} != set(got):
            bad.append(b)
        for k in want:
            if k[1] in got:
                t = dict(got[k[1]]); t.pop("id", None)
                tags[by[k]["id"]] = t
    (OUT / out).write_text(json.dumps(tags, ensure_ascii=False, indent=1))
    print(len(tags), "tagged of", len(items), "incomplete batches", bad)


{"prepare": prepare, "import": load, "scores": lambda: load("scores", "scores-v1.json")}[sys.argv[1]]()
