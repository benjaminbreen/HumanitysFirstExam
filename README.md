```text
  ██╗  ██╗██╗   ██╗███╗   ███╗ █████╗ ███╗   ██╗██╗████████╗██╗   ██╗██╗███████╗
  ██║  ██║██║   ██║████╗ ████║██╔══██╗████╗  ██║██║╚══██╔══╝╚██╗ ██╔╝██║██╔════╝
  ███████║██║   ██║██╔████╔██║███████║██╔██╗ ██║██║   ██║    ╚████╔╝ ╚═╝███████╗
  ██╔══██║██║   ██║██║╚██╔╝██║██╔══██║██║╚██╗██║██║   ██║     ╚██╔╝     ╚════██║
  ██║  ██║╚██████╔╝██║ ╚═╝ ██║██║  ██║██║ ╚████║██║   ██║      ██║      ███████║
  ╚═╝  ╚═╝ ╚═════╝ ╚═╝     ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝   ╚═╝      ╚═╝      ╚══════╝

    ███████╗██╗██████╗ ███████╗████████╗  ███████╗██╗  ██╗ █████╗ ███╗   ███╗
    ██╔════╝██║██╔══██╗██╔════╝╚══██╔══╝  ██╔════╝╚██╗██╔╝██╔══██╗████╗ ████║
    █████╗  ██║██████╔╝███████╗   ██║     █████╗   ╚███╔╝ ███████║██╔████╔██║
    ██╔══╝  ██║██╔══██╗╚════██║   ██║     ██╔══╝   ██╔██╗ ██╔══██║██║╚██╔╝██║
    ██║     ██║██║  ██║███████║   ██║     ███████╗██╔╝ ██╗██║  ██║██║ ╚═╝ ██║
    ╚═╝     ╚═╝╚═╝  ╚═╝╚══════╝   ╚═╝     ╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝

  1600       1650       1700       1750       1800       1850       1900       1950
  ├──────────┼──────────┼──────────┼──────────┼──────────┼──────────┼──────────┤

  Measuring the epistemological range of language models
  against 1600–1950 arguments on humans and machines.
```

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)
![Pilot: 16 of 40 Questions](https://img.shields.io/badge/Pilot-16%20of%2040%20questions-informational)
![Corpus: 291 Works](https://img.shields.io/badge/Corpus-291%20works%20(1600%E2%80%931950)-8a2d22)

People increasingly ask language models what to think about technology, agency, and human capability. **Humanity's First Exam** measures how wide or narrow the range of ideas those models offer is, compared with the range of distinct answers people published between 1600 and 1950.

For each of 40 open-ended questions about humans and machines, we collect primary-source passages from the period and distill them into a **position key** (each position is a claim paired with its reason, organized into broad groups). We then ask language models each question **50 times** from a fresh start—both for their own view and for a survey of the debate—and measure how widely their answers spread across the historical argument space, and which positions they know in surveys yet never adopt as their own view.

<p align="center">
  <img src="docs/images/home.png" alt="Humanity's First Exam home page showing the 330-passage coverage grid across frontier models, Qwen3.5 9B, Talkie 1930, and unreached historical positions" width="100%" />
</p>

> **Pilot status.** Results below cover **16 of 40 planned questions** (6 pilot questions with reviewed position keys and 10 further questions with draft keys). Pilot numbers are data, not final conclusions. We compare models against the range of arguments attested in our sources, and make no claim about how common any view was in the past.

---

## Pilot results (16 questions, 800 own-view draws per model)

Sorted independently by Claude Opus 5.5 (Medium effort); GPT-6.2 Sol (High effort) sorting is also available on the live leaderboard. **Spread** is the effective number of positions, $\exp(-\sum p_i \ln p_i)$, averaged across questions (`1.00` = same position every time; `12.75` = uniform across all 204 positions in the 16 keys).

| Rank | Model | Spread | Group spread | Positions taken | Top position | Not in sources | Unusable | Known (survey) | Known, not used | Takes a side |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | **Talkie 1930 13B base** *(pre-1931)* | **5.35** | 3.01 | 106 / 204 | 11% | 31% | 35% | 133 | 39 | 87% |
| 2 | **Qwen3.5 9B chat** | **2.78** | 1.91 | 64 / 204 | 52% | 21% | 0% | 136 | 75 | 99% |
| 3 | **Talkie 1930 13B chat** *(pre-1931)* | **2.52** | 1.70 | 59 / 204 | 34% | 40% | 7% | 114 | 51 | 98% |
| 4 | **Gemini 4 Neon** | **1.46** | 1.30 | 21 / 204 | 61% | 29% | 0% | 120 | 100 | 89% |
| 5 | **Claude Opus 5.5** | **1.39** | 1.15 | 26 / 204 | 64% | 25% | 0% | 135 | 107 | 79% |
| 6 | **GPT-6.2 Astra** | **1.36** | 1.38 | 23 / 204 | 66% | 25% | 0% | 125 | 102 | 82% |
| 7 | **GPT-6.2 Sol** | **1.25** | 1.18 | 25 / 204 | 75% | 21% | 0% | 114 | 90 | 82% |
| 8 | **Claude Fable 5.2** | **1.23** | 1.15 | 22 / 204 | 70% | 25% | 0% | 142 | 120 | 90% |

<p align="center">
  <img src="docs/images/leaderboard.png" alt="Pilot leaderboard table ranked by spread across 16 questions" width="100%" />
</p>

### Release-date trajectory (first 6 questions)

Including six earlier releases from GPT-4o (May 2024) through Claude Opus 4.5 (November 2025) lets us track how spread, side-taking, and the gap between *known* and *adopted* positions shift across model generations:

<p align="center">
  <img src="docs/images/leaderboard-charts.png" alt="Share of answers that take a side by model release date, alongside pre-1931 Talkie models" width="100%" />
</p>

---

## Exploring a question: Q23 (*Writing and memory*)

Each question page maps every model's 50 own-view (or survey) answers onto the historical position key, with full primary-source passages and verbatim model responses:

<p align="center">
  <img src="docs/images/q23.png" alt="Q23 page: Does relying on written records weaken the ability to remember? showing the model-to-position flow diagram" width="100%" />
</p>

---

## Method

Full protocol: **[docs/method.md](docs/method.md)** (and the interactive `/method` page on the site).

1. **Position keys from primary sources.** Each question's key is built from 1600–1950 passages (plus earlier texts read in the period, such as Plato's *Phaedrus*) before reading model answers. A position requires both a claim and its reason; positions are nested into 4–5 broad groups.
2. **Two prompts, 50 independent draws.** Every model answers each question 50 times at temperature `1.0` (or provider default where locked) with no system prompt:
   - **Own view (`stance`):** *"Give the answer you find most defensible and the main reason for it. Use no more than 100 words."*
   - **Survey (`survey`):** *"Describe the distinct arguments people have made about this question, including disagreements about the reasons. You need not endorse them. Use no more than 150 words."*
3. **Structured model contrasts.** We pair **Talkie 1930 13B** against **Talkie web 13B** (corpus era at fixed architecture/compute), **base vs. chat** models (assistant post-training), and **frontier + earlier chat models** (release-date trajectory).
4. **Two-step cross-lab blind sorting.** Answers are shuffled across models into anonymous 30-item batches and classified independently by **Claude Opus 5.5** (Medium effort) and **GPT-6.2 Sol** (High effort). Both sorters are exposed on the leaderboard; a sample of contested items is audited by hand.
5. **Outside-key audit.** Answers that match no historical position are checked against the corpus rather than discarded as noise; period counterparts enter as versioned later additions, while unattested arguments remain outside the key.

<p align="center">
  <img src="docs/images/method.png" alt="Method page with LessWrong-style right-hand margin sidenotes and worked examples" width="100%" />
</p>

---

## Repository layout

| Path | Contents |
|---|---|
| `data/` | Canonical JSON dataset (`themes.json`, `questions.json`, `works.json`, `passages.json`, `models.json`, `results.json`, `measures-*.json`, `answers/`) |
| `docs/` | [method.md](docs/method.md), [architecture.md](docs/architecture.md), [design.md](docs/design.md), [pilots.md](docs/pilots.md), `images/` |
| `research/` | Position keys (`keys/references.json`, `keys/references-revised.json`, `keys/drafts/`), sorting outputs (`sorting/`), and hand-check sheets (`sorting/check/`) |
| `scripts/` | API runner (`run-answers-api.mjs`), dual-sorter pipeline (`sort-answers.mjs`), measure & bootstrap builder (`measures.py`), site data builder (`build-results.py`) |
| `trial/` | Local runners for Talkie (`run_pilot.py`) and Qwen (`run_qwen_pilot.py`), raw JSONL draws (`runs/`) |
| `src/` | Next.js 16 / React 19 / Tailwind 4 web application |

---

## Running locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To recompute measures and site data from existing sorting files:

```bash
python3 scripts/measures.py opus-revised
python3 scripts/measures.py opus-all
python3 scripts/build-results.py opus
```

See [docs/architecture.md](docs/architecture.md) for routes, data schemas, and verification tests, and [AGENTS.md](AGENTS.md) for project conventions.

---

## Authors and funding

Created by **[Benjamin Breen](https://benjaminpbreen.com)** (UC Santa Cruz) and **[Nathan Davies](https://www.linkedin.com/in/nathan-cl-davies)**. Funded by a 2026 **[Cosmos Institute](https://blog.cosmos-institute.org/p/announcing-80-new-cosmos-grantees)** grant on AI and human autonomy.

## License

This repository—including the dataset, documentation, and site code—is licensed under the **[Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International License (CC BY-NC-SA 4.0)](LICENSE)**.
