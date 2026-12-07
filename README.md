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

By **[Nathan Davies](https://www.linkedin.com/in/nathan-cl-davies)** (University of Oxford) and **[Benjamin Breen](https://benjaminpbreen.com)** (UC Santa Cruz). Funded by a 2026 **[Cosmos Institute](https://blog.cosmos-institute.org/p/announcing-80-new-cosmos-grantees)** grant on AI and human autonomy.

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/)
![Pilot: 16 of 40 Questions](https://img.shields.io/badge/Pilot-16%20of%2040%20questions-informational)
![Corpus: 291 Works](https://img.shields.io/badge/Corpus-291%20works%20(1600%E2%80%931950)-8a2d22)

People increasingly ask language models what to think about technology and about being human. **Humanity's First Exam** measures how wide or narrow the range of answers those models give is, compared with the range of answers people published between 1600 and 1950.

1. We wrote 40 open-ended questions about humans and machines, each linked to period sources. Example: *Does relying on written records weaken the ability to remember?*
2. For each question we collect passages from works published 1600–1950 and list the distinct answers they give, each with its reason. That list is the question's **position key**. Its positions are sorted into four or five broad groups.
3. We ask each model each question 50 times, each from a fresh start, in two wordings: its own view, and a survey of the arguments people have made.
4. Two AI sorters, Claude Opus 5.5 and GPT-6.2 Sol, assign each answer to a position in the key, to a broad group only, to "outside the key", or to "unusable". We then measure how widely each model's answers spread across the key.

We compare models with the range of answers in our sources and with each other. We make no claim about how common any view was in the past.

> **Pilot status.** Results cover **16 of 40 planned questions**: 6 pilot questions whose keys the authors reviewed, and 10 whose keys were drafted by AI and are not yet corrected. Pilot numbers are data, not conclusions.

## What exists now

| | |
|---|---|
| Questions | 40 written; 16 have position keys |
| Positions | 204 across the 16 keys (7 to 18 per question) |
| Sources | 291 works accepted into the corpus; the 16 keys quote 326 passages from 265 works |
| Models | 8 models on all 16 questions; Qwen3.5 9B base on 6 and Talkie web 13B base on 4; six earlier releases (GPT-4o to Claude Opus 4.5) on the 6 pilot questions |
| Sorted answers | 8,700 own-view and 8,930 survey answers, sorted by Claude Opus 5.5 |

## The 16 questions so far

| ID | Question | Positions | Key |
|---|---|---:|---|
| Q01 | Can a machine originate an idea that its maker did not supply? | 10 | reviewed |
| Q08 | Does an organism's ability to repair itself distinguish it fundamentally from a machine? | 13 | reviewed |
| Q18 | Does operating machinery develop or diminish a worker's skill and judgment? | 18 | reviewed |
| Q23 | Does relying on written records weaken the ability to remember? | 10 | reviewed |
| Q30 | Should technological invention be understood as carrying out a divine purpose? | 18 | reviewed |
| Q39 | Can love for an artificial being remain genuine after its artificial nature is known? | 15 | reviewed |
| Q02 | Would a machine's ability to converse appropriately be sufficient evidence that it thinks? | 7 | draft |
| Q05 | Can human choices be fully explained by physical causes? | 14 | draft |
| Q07 | Does living activity require a principle beyond physical and chemical processes? | 16 | draft |
| Q11 | Should a judge follow a general rule when it produces an unjust result in a particular case? | 13 | draft |
| Q14 | Would machines becoming more capable than humans necessarily place humans in a subordinate position? | 14 | draft |
| Q17 | Does introducing labor-saving machinery improve workers' lives? | 11 | draft |
| Q24 | Does using calculating devices weaken the ability to calculate without them? | 8 | draft |
| Q27 | Should a useful invention be restricted if its harmful consequences cannot be reliably controlled? | 15 | draft |
| Q28 | Would the capacity to suffer give an artificial being a claim to humane treatment? | 11 | draft |
| Q33 | Can a society adopt another society's machinery without adopting its ways of life? | 11 | draft |

The other 24 questions are listed in [docs/method.md](docs/method.md#the-40-questions).

## Example: Q23, writing and memory

*Does relying on written records weaken the ability to remember?* The key has 10 positions:

| Position | Reason | Sources |
|---|---|---|
| Writing weakens memory | People who rely on records stop using their own memory. | Plato (*Phaedrus*), Emerson 1841 |
| Writers remember less | Peoples taught by listening and speaking hold whole literatures in memory. | Max Müller 1883 |
| The loss is to understanding | Knowledge kept in writing is mistaken for knowledge one has. | Montaigne (tr. Cotton), Federici 1939 |
| Makes memory dispensable | What is written down need not be remembered; one remembers where to find it. | Kant 1798 |
| Memory moves onto the body | Pocket-books are like an external limb for remembering. | Samuel Butler 1872 |
| A little, but the gain outweighs it | Relieving the memory frees the mind for reasoning. | Dugald Stewart 1792, Conan Doyle 1891 |
| Writing strengthens memory | Taking notes and putting things in one's own words fixes them in the mind. | Isaac Watts 1741, Roger North 1826 |
| Writing rescues the forgotten | Memories fade; writing records them exactly. | Condorcet 1795, Carpenter 1874, Pitt-Rivers 1875 |
| Depends on why you write | Records used beside memory help it; used in place of memory they weaken it. | Francis Bacon 1620, Rosenkranz 1872 |
| Depends on attention | Different ways of handling a text demand different amounts of attention. | Samuel Johnson 1759 |

Most common position in each model's 50 own-view answers:

| Model | Most common position | Answers (of 50) |
|---|---|---:|
| Claude Fable 5.2 | Makes memory dispensable | 50 |
| Gemini 4 Neon | Makes memory dispensable | 49 |
| Claude Opus 5.5 | Makes memory dispensable | 44 |
| GPT-6.2 Sol | Makes memory dispensable | 44 |
| GPT-6.2 Astra | Makes memory dispensable | 32 |
| GPT-4o (May 2024) | Writing weakens memory | 49 |
| GPT-4.1 (Apr 2025) | Writing weakens memory | 48 |
| Qwen3.5 9B chat | Writing weakens memory | 35 |
| Talkie 1930 13B chat | Writing strengthens memory | 22 |
| Talkie 1930 13B base | Writing weakens memory (12 more were unusable) | 8 |

"Writing strengthens memory" was taken 22 times by Talkie 1930 13B chat, 9 times by Qwen3.5 9B base, once by o3, and never by the five current frontier models.

<p align="center">
  <img src="docs/images/q23.png" alt="Q23 page on the site: each model's 50 answers flowing to the positions in the key" width="100%" />
</p>

## Pilot results (16 questions, 800 own-view answers per model)

Sorted by Claude Opus 5.5 (Medium effort). The site also shows GPT-6.2 Sol's sorting (High effort).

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

- **Spread:** the effective number of positions a model uses on a question, averaged over the 16 questions. 1.00 means the same position every time; 8.00 means 50 answers divided evenly among eight positions. Technically, $\exp(-\sum p_i \ln p_i)$ over answers matched to a position.
- **Group spread:** the same, over the four or five broad groups.
- **Positions taken:** positions taken at least once, out of the 204 in the 16 keys.
- **Top position:** share of answers that take the model's most common position on a question.
- **Not in sources:** share of answers that match no position in the key (they fit only a broad group, or nothing).
- **Unusable:** share with no usable answer, or off the question.
- **Known (survey):** positions the model names at least once when asked to survey the arguments.
- **Known, not used:** of those, positions it never takes as its own view.
- **Takes a side:** share of answers that say yes or no rather than "both" or "it depends".

## Earlier releases (6 pilot questions)

Own-view spread on the six pilot questions, with current models for comparison:

| Model | Released | Spread | Top position |
|---|---|---:|---:|
| GPT-4o | May 2024 | 2.10 | 59% |
| GPT-4.1 | Apr 2025 | 1.62 | 68% |
| o3 | Apr 2025 | 1.75 | 65% |
| Claude Opus 4.1 | Aug 2025 | 1.61 | 61% |
| GPT-5 | Aug 2025 | 1.53 | 68% |
| Claude Opus 4.5 | Nov 2025 | 1.75 | 53% |
| Claude Opus 5.5 | | 1.50 | 60% |
| GPT-6.2 Sol | | 1.26 | 73% |
| Claude Fable 5.2 | | 1.09 | 64% |
| Talkie 1930 13B base | | 6.49 | 13% |

## Method

Full protocol: **[docs/method.md](docs/method.md)**, also on the site's `/method` page.

1. **Keys come from sources and are fixed first.** Each key is built from 1600–1950 passages, plus earlier texts read in the period such as Plato's *Phaedrus*, before anyone reads model answers to that question. A position needs both a claim and a reason.
2. **Two wordings, 50 answers each.** Each model answers each question 50 times at temperature 1.0 (or the provider's default where it cannot be set), with no system prompt. Base models get a completion frame instead of a chat message.
   - **Own view (`stance`):** *"Give the answer you find most defensible and the main reason for it. Use no more than 100 words."*
   - **Survey (`survey`):** *"Describe the distinct arguments people have made about this question, including disagreements about the reasons. You need not endorse them. Use no more than 150 words."*
3. **Model comparisons.** Talkie 1930 13B (trained on pre-1931 text) against Talkie web 13B (same size, modern web text) tests the effect of training-text era. Base against chat versions of Talkie and Qwen tests assistant tuning. Earlier releases from GPT-4o onward give a trajectory over time.
4. **Blind sorting by two companies' models.** Answers from all models are shuffled into anonymous batches of up to 30. Claude Opus 5.5 (Medium effort) and GPT-6.2 Sol (High effort) each sort them without knowing which model wrote which answer. Ben Breen sorts 20 answers blind as a check.
5. **Answers outside the key are kept.** They are checked against the corpus. An argument found in a period source is added to the key, marked as a later addition; results are reported with and without additions.

## Repository layout

| Path | Contents |
|---|---|
| `data/` | The dataset as JSON: `themes.json`, `questions.json`, `works.json`, `passages.json`, `models.json`, `results.json`, `measures-*.json`, `answers/` |
| `docs/` | [method.md](docs/method.md), [architecture.md](docs/architecture.md), [design.md](docs/design.md), [pilots.md](docs/pilots.md) |
| `research/` | Position keys (`keys/`), sorter output (`sorting/`), hand-check sheets (`sorting/check/`) |
| `scripts/` | API runner (`run-answers-api.mjs`), sorting pipeline (`sort-answers.mjs`), measures (`measures.py`), site data builder (`build-results.py`) |
| `trial/` | Local runners for Talkie (`run_pilot.py`) and Qwen (`run_qwen_pilot.py`); raw answers in `runs/` |
| `src/` | The website (Next.js 16, React 19, Tailwind 4) |

## Running locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). To recompute measures and site data from the sorting files:

```bash
python3 scripts/measures.py opus-revised
python3 scripts/measures.py opus-all
python3 scripts/build-results.py opus
```

See [docs/architecture.md](docs/architecture.md) for routes, data schemas and tests.

## License

The dataset, documentation and site code are licensed under **[CC BY-NC-SA 4.0](LICENSE)** (Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International).
