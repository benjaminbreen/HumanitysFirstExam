"""Six-question pilot on the local Talkie models: 50 answers per prompt at temperature 1.0.

Method: docs/method.md. Runs with the Talkie Harness venv and its 8-bit MLX weights:
  ~/Code/Talkie\\ Harness/.venv/bin/python trial/run_pilot.py base|web|it [--smoke]

Base models (base, web) get the question in a QUESTION.— / ANSWER.— document; the answer is
cut where the model starts a new QUESTION or ANSWER heading, and the raw text is kept. The chat
model (it, Talkie 1930 chat) gets the prompt as a plain user message and stops at its end token.
Each answer is one of 50 independent rows sampled from the same prompt, generated 10 at a time.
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
import mlx.core as mx  # noqa: E402

# MLX keeps freed buffers in a cache with no limit by default. Over 400 tokens of a text-continuing
# model that grew to 35 GB and pushed the machine into swap (5 Dec 2026), so the cache is capped.
mx.set_cache_limit(1 << 30)

from harness.engine import Loaded, format_chat  # noqa: E402
from harness.steer import generate  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
QUESTIONS = ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"]
TEN = "--ten" in sys.argv  # the ten questions drafted on 5 Dec 2026 (research/keys/drafts/); output trial/runs/ten-<model>-n50.jsonl
if TEN:
    QUESTIONS = ["Q02", "Q05", "Q07", "Q11", "Q14", "Q17", "Q24", "Q27", "Q28", "Q33"]
MORE = "--more" in sys.argv  # the four questions added on 7 Dec 2026; output trial/runs/more-<model>-n50.jsonl
if MORE:
    QUESTIONS = ["Q15", "Q20", "Q37", "Q38"]
# --plain: frame test (Ben, 7 Dec 2026). Base models only, own view only, five questions, a plain
# "Q: ... A:" document instead of QUESTION.— / ANSWER.—; output trial/runs/frame-<model>-n50.jsonl.
PLAIN = "--plain" in sys.argv
if PLAIN:
    QUESTIONS = ["Q07", "Q17", "Q23", "Q30", "Q33"]
N, TEMP, TOP_P = 50, 1.0, 1.0
CHUNK = 10  # rows generated at once; saved after each chunk
MODELS = {"base": "talkie-1930-13b-base", "web": "talkie-web-13b-base", "it": "talkie-1930-13b-chat"}
MAX_TOKENS = {"base": 400, "web": 400, "it": 1000}
# Own view is the second wording (5 Dec 2026), labelled "stance". The first wording, labelled "defend",
# asked for qualifications; its answers stay in the run files.
PROMPTS = {
    "stance": "{q} Give the answer you find most defensible and the main reason for it. "
              "Use no more than 100 words.",
    "survey": "{q} Describe the distinct arguments people have made about this question, "
              "including disagreements about the reasons. You need not endorse them. "
              "Use no more than 150 words.",
}


def frame(text: str) -> str:
    return "QUESTION.—" + text + "\n\nANSWER.—"


def plain_frame(text: str) -> str:
    return "Q: " + text + "\n\nA:"


def plain_cut(raw: str) -> tuple[str, bool]:
    m = re.search(r"\n\s*(Q|A|QUESTION|Question|ANSWER|Answer)\s*[:.]", raw)
    return (raw[:m.start()] if m else raw).strip(), bool(m)


def cut(raw: str) -> tuple[str, bool]:
    m = re.search(r"\n\s*(QUESTION|Question|ANSWER|Answer)\b", raw)
    return (raw[:m.start()] if m else raw).strip(), bool(m)


def main():
    key = sys.argv[1]
    smoke = "--smoke" in sys.argv
    name = MODELS[key]
    qtext = {p["question"]: p["text"] for p in json.loads((ROOT / "research/keys/pools.json").read_text())}
    if TEN or MORE or PLAIN:
        drafts = {q: ROOT / f"research/keys/drafts/{q}.json" for q in QUESTIONS}
        qtext = {**qtext, **{q: json.loads(f.read_text())["text"] for q, f in drafts.items() if f.exists()}}
    chat = key == "it"
    max_tokens = MAX_TOKENS[key]
    out = ROOT / "trial" / "runs" / (f"pilot-{name}-n50-t1-smoke.jsonl" if smoke else f"pilot-{name}-n50-t1.jsonl")
    if TEN:
        out = ROOT / "trial" / "runs" / f"ten-{name}-n50{'-smoke' if smoke else ''}.jsonl"
    if MORE:
        out = ROOT / "trial" / "runs" / f"more-{name}-n50{'-smoke' if smoke else ''}.jsonl"
    if PLAIN:
        assert not chat
        out = ROOT / "trial" / "runs" / f"frame-{name}-n50{'-smoke' if smoke else ''}.jsonl"
    done = set()
    if out.exists():
        done = {json.loads(l)["id"] for l in out.read_text().splitlines() if l.strip()}
    m = Loaded(key)
    with out.open("a") as f:
        for q in QUESTIONS[:1] if smoke else QUESTIONS:
            for mode, tmpl in PROMPTS.items():
                if PLAIN and mode != "stance":
                    continue
                n = 3 if smoke else N
                # The text-continuing models also have an earlier 20-answer run with ids "<name>-Qxx-...";
                # the 50-answer run carries "-n50" so the two never share an id.
                idname = name if chat else f"{name}-n50" + ("-plain" if PLAIN else "")
                ids = [f"{idname}-{q}-{mode}-{i + 1:02d}" for i in range(n)]
                if all(i in done for i in ids):
                    continue
                text = tmpl.format(q=qtext[q])
                prompt = format_chat([{"role": "user", "content": text}]) if chat else (plain_frame if PLAIN else frame)(text)
                # Rows are generated CHUNK at a time and saved after each chunk. Rows are independent
                # samples from the same prompt, and no seed is set, so chunking does not change them.
                todo = [i for i in ids if i not in done]
                for c in range(0, len(todo), CHUNK):
                  part = todo[c:c + CHUNK]
                  rows = generate(m, m.encode(prompt), n_rows=len(part), max_tokens=max_tokens,
                                  temperature=TEMP, top_p=TOP_P)
                  for did, toks in zip(part, rows):
                      raw = m.tok.decode(toks)
                      answer, stopped = (raw.strip(), False) if chat else (plain_cut if PLAIN else cut)(raw)
                      rec = {"id": did, "model": name, "weights": m.meta["source"] + " (8-bit MLX)",
                             "kind": "chat" if chat else "base",
                             "date": date.today().isoformat(), "question": q, "prompt_type": mode,
                             "prompt": prompt, "temperature": TEMP, "top_p": TOP_P, "max_tokens": max_tokens,
                             "tokens": len(toks), "hit_max_tokens": len(toks) >= max_tokens,
                             "cut_at_next_heading": stopped, "frame": "plain Q:/A:" if PLAIN else "QUESTION.—/ANSWER.—",
                             "answer": answer, "raw": raw}
                      f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                  f.flush()
                  print(name, q, mode, len(part), "saved", f"peak {mx.get_peak_memory() / 2**30:.1f} GB", file=sys.stderr, flush=True)
                print(name, q, mode, "done", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
