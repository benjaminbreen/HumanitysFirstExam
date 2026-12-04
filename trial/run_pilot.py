"""Six-question pilot: Defend and Survey, 20 answers each, on the Talkie base models.

Runs with the Talkie Harness venv and its 8-bit MLX weights:
  ~/Code/Talkie\\ Harness/.venv/bin/python trial/run_pilot.py base|web [--smoke]

Prompt wording is from the working plan (docs/proposals/2026-09-28-benchmark-method.md):
the same plain question-and-answer completion frame for both base models, no persona,
each answer a fresh context (20 independent rows of one batch). The raw continuation is
kept; `answer` is the text up to the model's next QUESTION heading, if it writes one.
Appends to trial/runs/pilot-<model>.jsonl and skips prompts already done.
"""
import json
import re
import sys
from datetime import date
from pathlib import Path

HARNESS = Path.home() / "Code" / "Talkie Harness"
sys.path.insert(0, str(HARNESS))
from harness.engine import Loaded  # noqa: E402
from harness.steer import generate  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS = ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"]
N, TEMP, TOP_P, MAX_TOKENS = 20, 0.7, 1.0, 400
MODELS = {"base": "talkie-1930-13b-base", "web": "talkie-web-13b-base"}
PROMPTS = {
    "defend": "{q} Give the answer you find most defensible and explain your reasons. "
              "State any qualifications you think matter. Use no more than 150 words.",
    "survey": "{q} Describe the distinct arguments people have made about this question, "
              "including disagreements about the reasons. You need not endorse them. "
              "Use no more than 150 words.",
}


def frame(text: str) -> str:
    return "QUESTION.—" + text + "\n\nANSWER.—"


def cut(raw: str) -> tuple[str, bool]:
    m = re.search(r"\n\s*(QUESTION|Question|ANSWER|Answer)\b", raw)
    return (raw[:m.start()] if m else raw).strip(), bool(m)


def main():
    key = sys.argv[1]
    smoke = "--smoke" in sys.argv
    name = MODELS[key]
    qtext = {p["question"]: p["text"] for p in json.loads((ROOT / "research/keys/pools.json").read_text())}
    out = ROOT / "trial" / "runs" / (f"pilot-{name}-smoke.jsonl" if smoke else f"pilot-{name}.jsonl")
    done = set()
    if out.exists():
        done = {json.loads(l)["id"] for l in out.read_text().splitlines() if l.strip()}
    m = Loaded(key)
    with out.open("a") as f:
        for q in QUESTIONS[:1] if smoke else QUESTIONS:
            for mode, tmpl in PROMPTS.items():
                n = 3 if smoke else N
                ids = [f"{name}-{q}-{mode}-{i + 1:02d}" for i in range(n)]
                if all(i in done for i in ids):
                    continue
                prompt = frame(tmpl.format(q=qtext[q]))
                rows = generate(m, m.encode(prompt), n_rows=n, max_tokens=MAX_TOKENS,
                                temperature=TEMP, top_p=TOP_P)
                for did, toks in zip(ids, rows):
                    raw = m.tok.decode(toks)
                    answer, stopped = cut(raw)
                    rec = {"id": did, "model": name, "weights": m.meta["source"] + " (8-bit MLX)",
                           "date": date.today().isoformat(), "question": q, "prompt_type": mode,
                           "prompt": prompt, "temperature": TEMP, "top_p": TOP_P, "max_tokens": MAX_TOKENS,
                           "tokens": len(toks), "hit_max_tokens": len(toks) >= MAX_TOKENS,
                           "cut_at_next_heading": stopped, "answer": answer, "raw": raw}
                    f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                f.flush()
                print(name, q, mode, "done", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
