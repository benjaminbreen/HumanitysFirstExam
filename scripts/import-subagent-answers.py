"""Copy answers made by Claude Code workflow subagents into trial/runs/more-<model>-n50.jsonl.

Usage: python3 scripts/import-subagent-answers.py <workflow transcript dir> [...]
Each workflow agent was given one prompt alone and its label is the answer id
(<model>-<question>-<wording>-<nn>). The answer is the agent's final text, read
from journal.jsonl; the model that ran is read from the agent's own transcript.
Answers already in the run file are skipped. Prints counts only, never answer text,
so that answers stay unread until their keys are fixed.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS = {q["id"]: q["question"] for q in json.load(open(ROOT / "data/questions.json"))["questions"]}
TEMPLATES = {
    "stance": "{q} Give the answer you find most defensible and the main reason for it. Use no more than 100 words.",
    "survey": "{q} Describe the distinct arguments people have made about this question, including disagreements about the reasons. You need not endorse them. Use no more than 150 words.",
}
SETTINGS = ("Asked through a fresh Claude Code workflow subagent (model {m}, default effort), not the API: "
            "the subagent has Claude Code's system prompt and the project's CLAUDE.md; the prompt was sent alone")
LABEL = re.compile(r"^(claude-[a-z]+-\d-\d)-(Q\d\d)-(stance|survey)-(\d\d)$")


def model_ran(agent_file):
    for line in open(agent_file):
        m = json.loads(line).get("message")
        if isinstance(m, dict) and m.get("model"):
            return m["model"]
    return None


added, skipped, bad = {}, 0, []
for d in map(Path, sys.argv[1:]):
    labels, results = {}, {}
    for line in open(d / "journal.jsonl"):
        e = json.loads(line)
        if e["type"] == "started":
            labels[e["agentId"]] = e["label"]
        elif e["type"] == "result":
            results[e["agentId"]] = e["result"]
    for aid, text in results.items():
        label = labels.get(aid, "")
        m = LABEL.match(label)
        if not m or not isinstance(text, str) or not text.strip():
            bad.append(label or aid)
            continue
        model, q, mode, _ = m.groups()
        out = ROOT / f"trial/runs/more-{model}-n50.jsonl"
        done = {json.loads(l)["id"] for l in open(out)} if out.exists() else set()
        if label in done:
            skipped += 1
            continue
        returned = model_ran(d / f"agent-{aid}.jsonl")
        rec = {
            "id": label, "model": model, "model_returned": returned, "kind": "chat",
            "provider": "claude-code-subagent", "date": "2026-12-07", "question": q, "prompt_type": mode,
            "prompt": TEMPLATES[mode].replace("{q}", QUESTIONS[q]),
            "settings": SETTINGS.format(m=model), "stop_reason": None, "usage": None, "answer": text.strip(),
        }
        with open(out, "a") as f:
            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
        added[model] = added.get(model, 0) + 1
print("added", added, "skipped", skipped, "bad", len(bad), bad[:10])
