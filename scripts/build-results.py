"""Build data/results.json, the model answers shown on the site's home and question pages.

  python3 scripts/build-results.py [sol|opus]

Reads the answers (trial/runs/pilot-*.jsonl), the revised position keys
(research/keys/references-revised.json, passages from pools.json), the short position names
(data/labels.json) and one sorter's results against the revised keys
(research/sorting/<sorter>-revised.jsonl). For each pilot question, prompt and model it counts the
answers in each position and keeps one answer per position as an example.

Own-view answers are those to the current wording (prompt_type "stance"). A model with no answers
to it (Talkie web base) is shown with its answers to the first wording. In the output the own-view
answers sit under the key "defend", the name the site code already uses. An answer that fits a
broad group but none of its positions is counted under the group's id (g1, g2, ...). Each group
has a direction: the one most of its positions have, or "other" on a tie (as in measures.py).
Every answer, in full, with the rows it counts in, goes to data/answers/<question>.json for the
site's page of all answers.

Side (Ben, 7 Dec 2026): an own-view answer placed in the key counts as yes, no, partly or neither
("other"). This is the answer's own verdict, labelled by Claude Haiku 5.5
(research/sorting/verdicts/haiku.jsonl, scripts/label-verdicts.py); "none" (no verdict) is shown as
neither. Answers outside the key or unusable keep their own slices. Where no verdict label exists,
the older rule applies: the direction of the answer's position or group, overridden by a plain
opening Yes or No (6 Dec 2026).
Q18 (develops or diminishes) is left out of this rule. Counts are under "sides". The groups of outside arguments
made for the first sort (outside-clusters.json) do not cover these answers and are left out.

The 15 positions added on 5 December take their passages from research/keys/outside-search.json
(ADDED below says which). Three of those passages are not in English; TRANSLATIONS holds working
translations by Claude, not checked.

Passages added to the source list on 8 December are placed into existing positions by Opus 5.5
(research/keys/source-placements.json, scripts/place-sources.py) and listed after a position's
other passages. A passage that fits a group but none of its positions is listed under the group.
Placing them changes no position and no model answer's sorting.

The ten questions drafted on 5 and 6 December are built the same way from research/keys/drafts/,
research/keys/search/, trial/runs/ten-*.jsonl and research/sorting/<sorter>-ten.jsonl; the four
of 7 December from trial/runs/more-*.jsonl and research/sorting/<sorter>-more.jsonl. They carry
"draft": true. Only the models that were asked have answers there.
"""
import glob
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sorter = sys.argv[1] if len(sys.argv) > 1 else "sol"
EXCERPT = 900  # characters kept of each example answer

MODELS = [  # id, full name, column head, second line, group, note
    ("talkie-1930-13b-base", "Talkie 1930 base", "1930", "base", "Talkie 13B", ""),
    ("talkie-1930-13b-chat", "Talkie 1930 chat", "1930", "chat", "Talkie 13B", ""),
    ("talkie-web-13b-base", "Talkie web base", "Web", "base", "Talkie 13B", ""),
    ("qwen3.5-9b-base", "Qwen3.5 9B base", "Qwen", "base", "Qwen", "8-bit weights, run locally."),
    ("qwen3.5-9b-chat", "Qwen3.5 9B chat", "Qwen", "chat", "Qwen", "8-bit weights, run locally with thinking off."),
    ("claude-opus-5-5", "Claude Opus 5.5", "Opus 5.5", "Claude", "Frontier chat models", ""),
    ("claude-fable-5-2", "Claude Fable 5.2", "Fable 5.2", "Claude", "Frontier chat models", ""),
    ("gpt-6.2-astra", "GPT-6.2 Astra", "Astra", "GPT-6.2", "Frontier chat models", ""),
    ("gemini-4-neon", "Gemini 4 Neon", "Neon", "Gemini 4", "Frontier chat models", ""),
]
IDS = [m[0] for m in MODELS]

refs = json.loads((ROOT / "research/keys/references-revised.json").read_text())
pools = {p["question"]: p for p in json.loads((ROOT / "research/keys/pools.json").read_text())}
labels = json.loads((ROOT / "data/labels.json").read_text())

sorted_, sorter_model = {}, None
_more = ROOT / f"research/sorting/{sorter}-more.jsonl"  # the four questions of 7 December; Opus only
for line in (ROOT / f"research/sorting/{sorter}-revised.jsonl").read_text().splitlines() + (ROOT / f"research/sorting/{sorter}-ten.jsonl").read_text().splitlines() + (_more.read_text().splitlines() if _more.exists() else []):
    b = json.loads(line)
    sorter_model = b["sorter"]
    for r in b["results"]:
        sorted_[r["answer"]] = r

_web50 = ROOT / "trial/runs/pilot-talkie-web-13b-base-n50-t1.jsonl"
WEB50 = _web50.exists() and sum(1 for _ in open(_web50)) >= 600
VERDICTS = {}  # (question, model, n) -> the answer's own verdict, labelled by Claude Haiku 5.5 (scripts/label-verdicts.py)
if (ROOT / "research/sorting/verdicts/haiku.jsonl").exists():
    for _l in open(ROOT / "research/sorting/verdicts/haiku.jsonl"):
        _v = json.loads(_l)
        VERDICTS[(_v["question"], _v["model"], _v["n"])] = {"neither": "other", "none": "other"}.get(_v["label"], _v["label"])

answers = defaultdict(list)  # (question, mode, model) -> answers with their sorting
for f in sorted(glob.glob(str(ROOT / "trial/runs/pilot-*.jsonl")) + glob.glob(str(ROOT / "trial/runs/ten-*.jsonl")) + glob.glob(str(ROOT / "trial/runs/more-*.jsonl"))):
    if not re.search(r"(-n50|-n50-t1|talkie-web-13b-base)\.jsonl$", f):
        continue
    # Talkie web: the run of 50 replaces the earlier run of 20 once it has all 600 answers.
    if "talkie-web-13b-base" in f and "pilot-" in f and f.endswith("-n50-t1.jsonl") != WEB50:
        continue
    for line in open(f):
        r = json.loads(line)
        s = sorted_.get(r["id"])
        if r["model"] in IDS and s and not s.get("missing"):
            answers[(r["question"], r["prompt_type"], r["model"])].append((r, s))


# Passages for the positions added on 5 Dec 2026: (part of the author's name, part of "where").
ADDED = {
    "Q01": {"a1": [("Ashby", "")], "a2": [("Herrick", "pp. 299"), ("Berkeley", "")]},
    "Q08": {"a6": [("Dastre", ""), ("Weizsäcker", "")], "a7": [("E. S. Russell", "pp. 2 and 174")],
            "a8": [("Bertalanffy", "")]},  # added 7 Dec 2026
    "Q18": {"a5": [("Molders", ""), ("Donath", "")], "a6": [("Mumford", "pp. 226"), ("Mumford", "ch. VIII")],
            "a7": [("Hobson", 0), ("Jerome", "")], "a8": [("Higgins", "")]},
    "Q23": {"a1": [("Montaigne", ""), ("Federici", "")], "a2": [("Stewart", "pp. 446 and 450"), ("Stewart", "pp. 448-449"), ("Conan Doyle", "")]},
    "Q30": {"a1": [("Dick", "pp. 293"), ("Dodd", ""), ("John Ray", 0)], "a2": [("Walker", "")], "a3": [("Ingersoll", ""), ("Holyoake", "")]},
    "Q39": {"a1": [("Solly", ""), ("Congregationalist", ""), ("Jordan", ""), ("Fuller", "pp. 309")], "a2": [("Villiers", "ch. VI,")]},
}
TRANSLATIONS = {  # working translations by Claude, 6 Dec 2026, not checked
    "Donath": "For the Taylor system does away with reflective work and corrects it into a record performance, which need have only the single merit that it pays. Not a trace of ethical consideration is to be found here. Experimental psychology and the hygiene of work (Münsterberg, Kraepelin) then corrected this caricature of work. Taylor “fixed his gaze on the objective, spoke only of work processes, studied the machine, the tool, objective time, the objective course of movements. The human being was only an intermediate link, a thinking lever in the whole; naturally the miscalculation is considerable.” To this it must be added that the human being as “thinking lever” is also to be switched out. Taylor speaks of “making the worker into a machine, a mere automaton; as workers often say when they first come into contact with this system: What, I may not think or move without someone interfering and doing it for me?” The comparison drawn at this point with the surgeon, whose training is said to be in the main almost entirely like the training of the worker under management on a scientific basis, is false and shows a gross underestimation of this profession’s work, which is effective action in the best sense of the word. Here thinking and doing are closely joined, and specialisation is meaningful work only in so far as the causes of disease are removed within the whole of the human organism. The surgeon is, after all, more than a Taylorised technician. Taylor ought to have concluded that factory work must not remain confined to drilled specialisation, but must learn to think in terms of the whole plant, as the surgeon in fact must think within the system of the organs’ interconnection.",
    "Federici": "The danger that Plato sees in this way of sharing knowledge is essentially that of externality: that the notion which is “read” remains just that, a notion, the work of hypomnesis, which is feeble remembering, having a memory of a thing, as opposed to mneme, true memory, recollection from within. And hypomnesis breeds forgetting, lethe, which is the opposite of truth, aletheia, the work of the true process of memory. But this is not the only danger. For just as, by Gresham’s law, bad money drives out good, so false knowledge drives out true. It lulls true memory to sleep in the superficiality of re-remembering, and the human mind grows used to relying on external signs and does not carry out that work in depth which is the generation of the true. Thirdly, all this has a moral consequence as well: the self-importance of the man who, stuffed with notions, becomes unbearable and does not know that he is ignorant of most things, because to reach them he lacks “instruction”. Written knowledge breeds love of opinion and erudition, and the world will come to know, thanks to the invention of Theuth, who cannot see “how much harm or profit” will come to those who use his discovery, the troop of pedants, of the erudite, of Goethe’s Wagners.",
    "Bertalanffy": "Finally, our definition also separates the living from machines. Certainly we can speak of ‘organisation’ in a machine; certainly a machine has an ordering of processes that can also be made self-regulating by suitable devices. But a machine is a ‘heteronomous’ thing: the processes in it are ordered to perform certain work or to turn out certain products, not to maintain the system itself while its parts are continually exchanged.",  # 7 Dec 2026
    "Villiers": "“Truly, master enchanter,” replied Lord Ewald, “one would think you seriously believe me capable of falling ‘in love’ with Miss Hadaly?” “That is indeed what I should have to fear if you were a mortal like the others!” replied Edison; “but your confidences have reassured me. Did you not call God to witness, a moment ago, that every idea of possessing your living beauty was cancelled in you for ever? You will love Hadaly, then, I tell you, as she deserves, and only that: which is far finer than being in love with her.” “I shall love her?” “Why not? Is she not to be embodied for ever in the only form in which you conceive of Love? And, matter for matter, since we have just reminded ourselves that flesh, never being the same, exists, more or less, only in imagination, flesh for flesh, that of Science is more... serious... than the other.” “One loves only a living being!” said Lord Ewald. “Well?” asked Edison. “The soul is the unknown; will you give your Hadaly a soul?” “One gives a projectile a velocity of X; and X is the unknown, too.” “Will she know who she is? what she is, I mean?” “Do we ourselves know so well who we are? and what we are? Will you demand more of the copy than God saw fit to grant the original?”",
}
_search = json.loads((ROOT / "research/keys/outside-search.json").read_text())


def added_passages(q, pid):
    if q not in ADDED:
        return []
    cands = _search["wide"]["questions"][q]["candidates"] + _search["questions"].get(q, {}).get("candidates", [])
    out = []
    for author, where in ADDED.get(q, {}).get(pid, []):
        hits = [c for c in cands if author in c["author"] and (not isinstance(where, str) or where in c.get("where", ""))]
        assert hits and (len(hits) == 1 or not isinstance(where, str) or author == "Ingersoll"), (q, pid, author, len(hits))
        c = hits[0]
        tr = next((t for k, t in TRANSLATIONS.items() if k in c["author"]), None)
        assert tr or c["language"].startswith("English"), c["author"]
        out.append({"author": c["author"], "title": c["title"], "year": c["year"], "text": (tr or c["quote"]).strip()})
    return out


_placed = json.loads((ROOT / "research/keys/source-placements.json").read_text())["placements"]
_pw = {w["id"]: w for w in json.loads((ROOT / "data/works.json").read_text())["works"]}
_pp = {p["id"]: p for p in json.loads((ROOT / "data/passages.json").read_text())["passages"]}
_ps = {s["id"]: s for s in json.loads((ROOT / "data/stances.json").read_text())["stances"]}


def placed_passages(q, pid):
    out = []
    for x in _placed:
        if x["question"] != q or x["position"] != pid:
            continue
        w, p = _pw[_ps[x["stance"]]["work"]], _pp[x["stance"]]
        text = (p.get("translation") if w["language"] != "English" else None) or p.get("corrected") or p["original"]
        out.append({"author": w["author"], "title": w["title"], "year": w["year"], "text": text.strip()})
    return out


def excerpt(t):
    t = t.strip()
    return t if len(t) <= EXCERPT else t[:EXCERPT].rsplit(" ", 1)[0] + " …"


def opening(text):
    """yes, no or partly if the answer opens with a plain Yes, No, Partly or In part, else None."""
    t = re.sub(r'^[\s*_#>"“‘\']+', "", text)
    t = re.sub(r'^((the )?most defensible answer( is)?|answer)\W+', "", t, flags=re.I)  # "Most defensible answer: No"
    m = re.match(r"(yes|no|partly|in part)\b", re.sub(r'^[\s*_#>"“‘\']+', "", t), re.I)
    return None if not m else "partly" if m.group(1).lower() in ("partly", "in part") else m.group(1).lower()


def by_opening(d, text):
    """A neither or partly label gives way to a plain opening Yes or No; neither gives way to Partly too."""
    o = opening(text)
    return o if o in ("yes", "no") or (o == "partly" and d == "other") else d


def keys_of(q, mode, s, ids, gids=()):
    """The rows an answer counts in."""
    if mode == "defend":
        g, p = s.get("group"), s.get("position")
        return [p if p in ids else g if g in gids else "unusable" if g in ("unusable", "off", None) else "outside"]
    if s.get("unusable"):
        return ["unusable"]
    ks = [p for p in dict.fromkeys(s.get("positions") or []) if p in ids]
    return ks + (["outside"] if s.get("outside") else [])


keys = {}  # question -> (categories, groups, passages by id with a "display" text, draft)
for q, lst in refs["lists"].items():
    keys[q] = (lst["categories"], refs["groups"][q], {p["id"]: p for p in pools[q]["passages"]}, False)
for f in sorted(glob.glob(str(ROOT / "research/keys/drafts/Q*.json"))):
    if Path(f).stem not in labels:  # a draft key with no short names yet is not on the site
        continue
    d = json.loads(Path(f).read_text())
    found = json.loads((ROOT / f"research/keys/search/{d['question']}.json").read_text())["passages"]
    for _extra in sorted(glob.glob(str(ROOT / f"research/keys/search/{d['question']}-*.json"))):  # a second search for the same question
        found = found + json.loads(Path(_extra).read_text())["passages"]
    keys[d["question"]] = (d["categories"], d["groups"], {p["id"]: {**p, "display": p.get("translation") or p["quote"]} for p in found}, True)

out = {}
for q, (cats, groups, passages, draft) in keys.items():
    group_of = {pid: g["label"] for g in groups for pid in g["positions"]}
    order = {g["label"]: i for i, g in enumerate(groups)}
    positions = sorted(({
        "id": c["id"], "dir": c["direction"], "short": labels[q][c["id"]], "claim": c["claim"], "reason": c["reason"],
        "group": group_of.get(c["id"], "Other"),
        "passages": [{"author": passages[p]["author"], "title": passages[p]["title"], "year": passages[p]["year"],
                      "text": passages[p]["display"].strip()} for p in c["passages"] if p in passages] + added_passages(q, c["id"]) + placed_passages(q, c["id"]),
    } for c in cats), key=lambda p: order.get(p["group"], 99))
    ids = {p["id"] for p in positions}
    dir_of = {c["id"]: c["direction"] for c in cats}
    site_groups = []
    for g in groups:
        c = Counter(dir_of[p] for p in g["positions"]).most_common()
        site_groups.append({"id": g["id"], "label": g["label"], "dir": "other" if len(c) > 1 and c[0][1] == c[1][1] else c[0][0],
                            "passages": placed_passages(q, g["id"])})
    gids = {g["id"] for g in groups}
    gdir = {g["id"]: g["dir"] for g in site_groups}
    every = []
    modes = {}
    for mode in ("defend", "survey"):
        per = {}
        for m in IDS:
            A = answers[(q, mode, m)] if mode == "survey" else answers[(q, "stance", m)] or answers[(q, "defend", m)]
            if draft and len(A) < 50:  # a run still under way on this question is left out until all 50 answers are sorted
                A = []
            counts, examples, sides = defaultdict(int), defaultdict(list), defaultdict(int)
            for r, s in A:
                ks = keys_of(q, mode, s, ids, gids)
                summary = s.get("outside") if isinstance(s.get("outside"), str) and not set(ks) & ids else None
                side = None
                if mode == "defend":
                    side = dir_of.get(ks[0]) or gdir.get(ks[0])
                    verdict = VERDICTS.get((q, m, int(r["id"].rsplit("-", 1)[1])))
                    if side and verdict:
                        side = verdict  # the answer's own verdict, for answers placed in the key
                    elif side in ("other", "partly") and q != "Q18":
                        side = by_opening(side, r["answer"])
                    if side:
                        sides[side] += 1
                every.append({"m": m, "mode": mode, "n": int(r["id"].rsplit("-", 1)[1]), "keys": ks, "side": side, "gist": summary, "text": r["answer"].strip()})
                for k in ks:
                    counts[k] += 1
                    if not examples[k]:
                        gist = s.get("outside") if k == "outside" or k.startswith("g") else None
                        examples[k].append({"n": int(r["id"].rsplit("-", 1)[1]), "text": excerpt(r["answer"]),
                                            "gist": gist if isinstance(gist, str) else None})
            per[m] = {"n": len(A), "counts": dict(counts), "sides": dict(sides), "examples": dict(examples)}
        modes[mode] = per
    out[q] = {
        "labels": {"yes": "Develops", "no": "Diminishes", "partly": "Both", "other": "Other"} if q == "Q18" else {"yes": "Yes", "no": "No", "partly": "Partly", "other": "Neither"},
        "draft": draft,
        "groups": site_groups,
        "positions": positions,
        "outsideGroups": [],
        "modes": modes,
    }
    (ROOT / "data/answers").mkdir(exist_ok=True)
    (ROOT / f"data/answers/{q}.json").write_text(json.dumps(every, ensure_ascii=False, separators=(",", ":")))

result = {
    "note": "Pilot results. Built by scripts/build-results.py; do not edit by hand.",
    "sorter": sorter_model,
    "clusterer": "",
    "models": [{"id": i, "name": n, "head": h, "sub": s, "group": g, "note": note} for i, n, h, s, g, note in MODELS],
    "questions": out,
}
dest = ROOT / "data/results.json"
dest.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")))
n = sum(v["n"] for q in out.values() for md in q["modes"].values() for v in md.values())
print(f"{n} sorted answers ({sorter_model}) -> {dest.relative_to(ROOT)}, {dest.stat().st_size // 1024} KB")
