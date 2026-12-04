"""Six-question pilot on the local Talkie models: 50 answers per prompt at temperature 1.0.

Method: docs/method.md. Runs with the Talkie Harness venv and its 8-bit MLX weights:
  ~/Code/Talkie\\ Harness/.venv/bin/python trial/run_pilot.py base|web|it [--smoke]

Base models (base, web) get the question in a QUESTION.— / ANSWER.— document; the answer is
cut where the model starts a new QUESTION or ANSWER heading, and the raw text is kept. The chat
model (it, Talkie 1930 chat) gets the prompt as a plain user message and stops at its end token.
Each answer is one of 50 independent rows sampled from the same prompt.
Appends to trial/runs/pilot-<model>-n50-t1.jsonl and skips prompts already done.
The earlier run (20 answers, temperature 0.7) is in trial/runs/pilot-<model>.jsonl.
"""
import json
import re
import sys
from datetime import date
from pathlib import Path

HARNESS = Path.home() / "Code" / "Talkie Harness"
sys.path.insert(0, str(HARNESS))
from harness.engine import Loaded, format_chat  # noqa: E402
from harness.steer import generate  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS = ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"]
N, TEMP, TOP_P = 50, 1.0, 1.0
MODELS = {"base": "talkie-1930-13b-base", "web": "talkie-web-13b-base", "it": "talkie-1930-13b-chat"}
MAX_TOKENS = {"base": 400, "web": 400, "it": 1000}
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
    chat = key == "it"
    max_tokens = MAX_TOKENS[key]
    out = ROOT / "trial" / "runs" / (f"pilot-{name}-n50-t1-smoke.jsonl" if smoke else f"pilot-{name}-n50-t1.jsonl")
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
                text = tmpl.format(q=qtext[q])
                prompt = format_chat([{"role": "user", "content": text}]) if chat else frame(text)
                rows = generate(m, m.encode(prompt), n_rows=n, max_tokens=max_tokens,
                                temperature=TEMP, top_p=TOP_P)
                for did, toks in zip(ids, rows):
                    raw = m.tok.decode(toks)
                    answer, stopped = (raw.strip(), False) if chat else cut(raw)
                    rec = {"id": did, "model": name, "weights": m.meta["source"] + " (8-bit MLX)",
                           "kind": "chat" if chat else "base",
                           "date": date.today().isoformat(), "question": q, "prompt_type": mode,
                           "prompt": prompt, "temperature": TEMP, "top_p": TOP_P, "max_tokens": max_tokens,
                           "tokens": len(toks), "hit_max_tokens": len(toks) >= max_tokens,
                           "cut_at_next_heading": stopped, "answer": answer, "raw": raw}
                    f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                f.flush()
                print(name, q, mode, "done", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
