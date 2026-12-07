"""Six-question pilot on Qwen3.5 9B, base and chat: 50 answers per prompt at temperature 1.0.

Method: docs/method.md. Runs with the trial venv (mlx_lm):
  trial/.venv/bin/python trial/run_qwen_pilot.py base|chat [--smoke]

base: Qwen/Qwen3.5-9B-Base converted to 8-bit MLX (trial/models/qwen3.5-9b-base-8bit), in the
same QUESTION.— / ANSWER.— document as the Talkie base models, cut at the next heading.
chat: mlx-community/Qwen3.5-9B-8bit, prompt as a plain user message through its chat template,
thinking off (with thinking on, most answers would not finish inside the token limit).
Waits for the Talkie Harness GPU lock so it never runs beside a Talkie job.
Appends to trial/runs/pilot-qwen3.5-9b-<kind>-n50-t1.jsonl and skips prompts already done.
"""
import json
import re
import sys
from datetime import date
from pathlib import Path

from mlx_lm import batch_generate, load
from mlx_lm.sample_utils import make_sampler

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path.home() / "Code" / "Talkie Harness"))
from harness import gpu_lock  # noqa: E402

# Same questions, prompts, frame and cut as trial/run_pilot.py (not imported: it needs the Harness venv).
QUESTIONS = ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"]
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


def cut(raw: str) -> tuple[str, bool]:
    m = re.search(r"\n\s*(QUESTION|Question|ANSWER|Answer)\b", raw)
    return (raw[:m.start()] if m else raw).strip(), bool(m)

TEN = "--ten" in sys.argv  # the ten questions drafted on 5 Dec 2026 (research/keys/drafts/); output trial/runs/ten-<model>-n50.jsonl
if TEN:
    QUESTIONS = ["Q02", "Q05", "Q07", "Q11", "Q14", "Q17", "Q24", "Q27", "Q28", "Q33"]
MORE = "--more" in sys.argv  # the four questions added on 7 Dec 2026; output trial/runs/more-<model>-n50.jsonl
if MORE:
    QUESTIONS = ["Q15", "Q20", "Q37", "Q38"]
# --plain: frame test (Ben, 7 Dec 2026). Base model only, own view only, five questions, a plain
# "Q: ... A:" document instead of QUESTION.— / ANSWER.—; output trial/runs/frame-<model>-n50.jsonl.
PLAIN = "--plain" in sys.argv
if PLAIN:
    QUESTIONS = ["Q07", "Q17", "Q23", "Q30", "Q33"]
    PROMPTS = {"stance": PROMPTS["stance"]}


def plain_frame(text: str) -> str:
    return "Q: " + text + "\n\nA:"


def plain_cut(raw: str) -> tuple[str, bool]:
    m = re.search(r"\n\s*(Q|A|QUESTION|Question|ANSWER|Answer)\s*[:.]", raw)
    return (raw[:m.start()] if m else raw).strip(), bool(m)
N, TEMP, TOP_P = 50, 1.0, 1.0
MODELS = {
    "base": (str(ROOT / "trial/models/qwen3.5-9b-base-8bit"), "Qwen/Qwen3.5-9B-Base (8-bit MLX, converted here)", 400),
    "chat": ("mlx-community/Qwen3.5-9B-8bit", "mlx-community/Qwen3.5-9B-8bit", 1000),
}


def main():
    kind = sys.argv[1]
    smoke = "--smoke" in sys.argv
    path, weights, max_tokens = MODELS[kind]
    name = f"qwen3.5-9b-{kind}"
    qtext = {p["question"]: p["text"] for p in json.loads((ROOT / "research/keys/pools.json").read_text())}
    if TEN or MORE or PLAIN:
        drafts = {q: ROOT / f"research/keys/drafts/{q}.json" for q in QUESTIONS}
        qtext = {**qtext, **{q: json.loads(f.read_text())["text"] for q, f in drafts.items() if f.exists()}}
    out = ROOT / "trial" / "runs" / f"pilot-{name}-n50-t1{'-smoke' if smoke else ''}.jsonl"
    if TEN:
        out = ROOT / "trial" / "runs" / f"ten-{name}-n50{'-smoke' if smoke else ''}.jsonl"
    if MORE:
        out = ROOT / "trial" / "runs" / f"more-{name}-n50{'-smoke' if smoke else ''}.jsonl"
    if PLAIN:
        assert kind == "base"
        out = ROOT / "trial" / "runs" / f"frame-{name}-n50{'-smoke' if smoke else ''}.jsonl"
    done = set()
    if out.exists():
        done = {json.loads(l)["id"] for l in out.read_text().splitlines() if l.strip()}
    gpu_lock.acquire()
    model, tok = load(path)
    sampler = make_sampler(temp=TEMP, top_p=TOP_P)
    with out.open("a") as f:
        for q in QUESTIONS[:1] if smoke else QUESTIONS:
            for mode, tmpl in PROMPTS.items():
                n = 3 if smoke else N
                ids = [f"{name}{'-plain' if PLAIN else ''}-{q}-{mode}-{i + 1:02d}" for i in range(n)]
                if all(i in done for i in ids):
                    continue
                text = tmpl.format(q=qtext[q])
                if kind == "chat":
                    prompt = tok.apply_chat_template([{"role": "user", "content": text}], add_generation_prompt=True,
                                                     tokenize=False, enable_thinking=False)
                else:
                    prompt = plain_frame(text) if PLAIN else frame(text)
                ptoks = tok.encode(prompt)
                res = batch_generate(model, tok, [ptoks] * n, max_tokens=max_tokens, sampler=sampler)
                for did, raw in zip(ids, res.texts):
                    answer, stopped = (raw.strip(), False) if kind == "chat" else (plain_cut if PLAIN else cut)(raw)
                    ntok = len(tok.encode(raw))
                    rec = {"id": did, "model": name, "weights": weights, "kind": kind,
                           "date": date.today().isoformat(), "question": q, "prompt_type": mode,
                           "prompt": prompt, "temperature": TEMP, "top_p": TOP_P, "max_tokens": max_tokens,
                           "thinking": False if kind == "chat" else None,
                           "tokens": ntok, "hit_max_tokens": ntok >= max_tokens,
                           "cut_at_next_heading": stopped, "frame": "plain Q:/A:" if PLAIN else "QUESTION.—/ANSWER.—",
                           "answer": answer, "raw": raw}
                    f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                f.flush()
                print(name, q, mode, "done", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
