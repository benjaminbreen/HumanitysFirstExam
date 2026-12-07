"""Build the two standalone pilot visualizations in viz/ from the answers, keys and sorting.

  python3 scripts/build-viz.py [sol]

Reads trial/runs/pilot-*.jsonl, research/keys/references.json and pools.json, and
research/sorting/<sorter>.jsonl; writes viz/leaderboard.html, viz/questions.html and viz/outside.html from the
templates in viz/templates/, with the data inlined so each file stands alone.
"""
import glob
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sorter = sys.argv[1] if len(sys.argv) > 1 else "sol"

MODELS = [  # id, label, kind, maker, note
    ("claude-opus-5-5", "Claude Opus 5.5", "chat", "Anthropic", ""),
    ("claude-fable-5-2", "Claude Fable 5.2", "chat", "Anthropic", ""),
    ("gpt-6.2-sol", "GPT-6.2 Sol", "chat", "OpenAI", ""),
    ("gpt-6.2-astra", "GPT-6.2 Astra", "chat", "OpenAI", ""),
    ("talkie-1930-13b-chat", "Talkie 1930", "chat", "Talkie", ""),
    ("talkie-1930-13b-base", "Talkie 1930", "base", "Talkie", "earlier run: 20 per prompt, temp. 0.7"),
    ("talkie-web-13b-base", "Talkie web", "base", "Talkie", "earlier run: 20 per prompt, temp. 0.7"),
]
SHORT = {"Q01": "Machine originality", "Q08": "Self-repair", "Q18": "Machines and skill",
         "Q23": "Writing and memory", "Q30": "Invention and God", "Q39": "Loving the artificial"}

refs = json.loads((ROOT / "research/keys/references.json").read_text())
pools = {p["question"]: p for p in json.loads((ROOT / "research/keys/pools.json").read_text())}

labels = json.loads((ROOT / "data/labels.json").read_text())
questions = {}
for q, lst in refs["lists"].items():
    group_of = {pid: g for g, ids in refs["groups"][q].items() for pid in ids}
    passages = {p["id"]: p for p in pools[q]["passages"]}
    questions[q] = {
        "text": pools[q]["text"], "short": SHORT[q], "groups": list(refs["groups"][q]),
        "labels": {"yes": "Develops", "no": "Diminishes", "other": "Other"} if q == "Q18" else {"yes": "Yes", "no": "No", "other": "Other"},
        "positions": [{
            "id": c["id"], "dir": c["direction"], "claim": c["claim"], "short": labels[q][c["id"]], "reason": c["reason"],
            "group": group_of.get(c["id"], "Other"),
            "passages": [{"author": passages[pid]["author"], "title": passages[pid]["title"], "year": passages[pid]["year"],
                          "text": passages[pid]["display"]} for pid in c["passages"] if pid in passages],
        } for c in lst["categories"]],
    }
    # Order positions by group, as the key lists them.
    order = {g: i for i, g in enumerate(questions[q]["groups"])}
    questions[q]["positions"].sort(key=lambda p: order.get(p["group"], 99))

sorted_ = {}
for line in (ROOT / f"research/sorting/{sorter}.jsonl").read_text().splitlines():
    b = json.loads(line)
    for r in b["results"]:
        sorted_[r["answer"]] = r
sorter_model = json.loads(line)["sorter"]

answers = []
ids = {m[0] for m in MODELS}
for f in glob.glob(str(ROOT / "trial/runs/pilot-*.jsonl")):
    if not re.search(r"(-n50|-n50-t1|talkie-(1930|web)-13b-base)\.jsonl$", f):
        continue
    for line in open(f):
        r = json.loads(line)
        if r["model"] not in ids:
            continue
        s = sorted_.get(r["id"])
        a = {"id": r["id"], "m": r["model"], "q": r["question"], "mode": r["prompt_type"], "text": r["answer"][:1600]}
        if s and not s.get("missing"):
            if r["prompt_type"] == "defend":
                a["pos"] = s.get("position")
                if s.get("outside"):
                    a["out"] = [s["outside"]]
            else:
                a["pos_list"] = s.get("positions") or []
                a["out"] = s.get("outside") or []
                a["unusable"] = bool(s.get("unusable"))
            a["feel"] = s.get("feeling")
        answers.append(a)

bank = json.loads((ROOT / "data/questions.json").read_text())["questions"]
stances = json.loads((ROOT / "data/stances.json").read_text())["stances"]
works = {w["id"]: w for w in json.loads((ROOT / "data/works.json").read_text())["works"]}


def tally(qid):  # as the site's question list counts them: yes, no, and everything else as other
    sides = [x["side"] for x in stances if x["question"] == qid]
    return {"yes": sides.count("yes"), "no": sides.count("no"), "other": len(sides) - sides.count("yes") - sides.count("no")}


themes = sorted(json.loads((ROOT / "data/themes.json").read_text())["themes"], key=lambda t: t["order"])
data = {
    "bank": [{"id": q["id"], "theme": q["theme"], "question": q["question"],
              "tally": tally(q["id"])} for q in bank],
    "themes": [{"slug": t["slug"], "name": t["name"], "question": t["question"], "summary": t["summary"]} for t in themes],
    "models": [{"id": i, "label": l, "kind": k, "maker": mk, "note": n} for i, l, k, mk, n in MODELS],
    "questions": questions, "answers": answers,
    # one row per source passage, for the hero grid (hero-mockups.html)
    "sources": [{"q": x["question"], "a": works[x["work"]]["authorShort"], "t": works[x["work"]]["title"], "y": works[x["work"]]["year"]}
                for x in stances if x["work"] in works],
    "sorter": sorter_model, "sortedCount": sum(1 for a in answers if "feel" in a), "total": len(answers),
}
blob = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
# Groups of outside-the-key arguments (scripts/cluster-outside.mjs), for viz/outside.html.
clusters = None
if (ROOT / "research/sorting/outside-clusters.json").exists():
    c = json.loads((ROOT / "research/sorting/outside-clusters.json").read_text())
    lists = json.loads((ROOT / "research/keys/references.json").read_text())["lists"]
    for q, v in c["questions"].items():
        v["key"] = [{"id": p["id"], "answer": p["direction"], "claim": p["claim"]} for p in lists[q]["categories"]]
        for g in v["groups"]:
            g["ids"] = [u["answer"] for u in g.pop("uses", [])]  # answer ids, for site-question.html
    c["models"] = {i: l + (" " + k if mk == "Talkie" else "") for i, l, k, mk, _ in MODELS}
    clusters = json.dumps(c, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
for t in sorted((ROOT / "viz/templates").glob("*.html")):
    results = (ROOT / "data/results.json").read_text() if (ROOT / "data/results.json").exists() else "null"  # scripts/build-results.py
    (ROOT / "viz" / t.name).write_text(t.read_text().replace("/*__DATA__*/null", blob).replace("/*__CLUSTERS__*/null", clusters or "null")
                                       .replace("/*__RESULTS__*/null", results.replace("</", "<\\/")))
print(f"{data['sortedCount']}/{data['total']} answers sorted by {sorter_model}; built every page in viz/templates")
