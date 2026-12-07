"""Copy answers made by Codex subagents into the run files.

Usage: python3 scripts/import-codex-answers.py [/Users/benbreen/codex-answers]

The folder holds check.jsonl and main.jsonl (id, model, prompt) and out/<id>.txt,
one answer per file, written by Codex following INSTRUCTIONS.md in that folder.
Check answers (ids ending -cNN) go to trial/runs/codexcheck-<model>.jsonl; the
rest go to trial/runs/more-<model>-n50.jsonl. Answers already in a run file are
skipped. Prints counts only.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "/Users/benbreen/codex-answers")
LABEL = re.compile(r"^(gpt-6\.2-[a-z]+)-(Q\d\d)-(stance|survey)-(c?\d\d)$")
SETTINGS = ("Asked through a fresh Codex subagent (model {m}, reasoning effort low), not the API; "
            "the prompt was sent alone, from a folder outside the project")

added, skipped, missing = {}, 0, 0
for name in ("check", "main"):
    for line in open(SRC / f"{name}.jsonl"):
        p = json.loads(line)
        f = SRC / "out" / f"{p['id']}.txt"
        if not f.exists() or not f.read_text().strip():
            missing += 1
            continue
        model, q, mode, n = LABEL.match(p["id"]).groups()
        out = ROOT / "trial/runs" / (f"codexcheck-{model}.jsonl" if n.startswith("c") else f"more-{model}-n50.jsonl")
        done = {json.loads(l)["id"] for l in open(out)} if out.exists() else set()
        if p["id"] in done:
            skipped += 1
            continue
        rec = {"id": p["id"], "model": model, "model_returned": None, "kind": "chat", "provider": "codex-subagent",
               "date": "2026-12-07", "question": q, "prompt_type": mode, "prompt": p["prompt"],
               "settings": SETTINGS.format(m=model), "stop_reason": None, "usage": None,
               "answer": f.read_text().strip()}
        with open(out, "a") as fh:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
        added[out.name] = added.get(out.name, 0) + 1
print("added", added, "skipped", skipped, "not yet written", missing)
