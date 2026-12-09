# Humanity's First Exam — rules for agents

## Read this first: this is a sprint

This is a three-month exploratory project (Ben, 3 Dec 2026). Favour simple,
quick changes over formal process. Don't add gates, provenance records,
labels or documentation that Ben didn't ask for. When a choice is small,
make it and say so in a line. Record only the main research decisions.

**The method is [docs/method.md](docs/method.md).** Ben approved it on
3 Dec 2026. Read it before doing research work. Where an older document
disagrees with it, the method holds.

## The aim

People increasingly ask language models what to think about technology and
about being human. This project measures how wide or narrow the range of
ideas those models offer is, compared with the range of answers people gave
between 1600 and 1950.

For each of 40 questions about humans and machines, we collect period
passages and list the distinct answers they give, each with its reason (the
position key). Then we ask many models each question 50 times and see where
their answers fall. Does one model put most of its answers into one or two
positions, while another spreads across many? Does assistant tuning narrow a
model? Does training on modern text rather than pre-1931 text? Which
documented positions do models know but never take as their own?

The comparison is with the range of answers in our sources, and between
models. We do not know how common any view was in the past and make no claim
about it. Answers that fall outside a key, and documented positions that
models never reach, are the main objects of interest.

The outputs are a dataset, a leaderboard, charts, and two papers (technical
and historical).

## Who decided what

This repo is edited by many AI sessions. Their drafts must never be mistaken
for decisions. Every statement in the docs is one of three kinds:

- **Decided.** Ben Breen or Nathan Davies said so. Listed below with the date
  and the source. An agent may add an item here **only** when Ben or Nathan
  states the decision in the conversation, and must record the date.
- **House rules.** How work is done here (register, labeling, design).
  Changed only when Ben or Nathan asks.
- **Proposals and records.** Everything else an agent drafts. Drafts live in
  `docs/proposals/`, records of runs in `docs/pilots.md`. They bind nobody.
  Edit the existing proposal rather than starting a new one.

If a doc states a rule without a source, treat it as a draft and ask.

**Do the work; don't ask for sign-off.** Ben has Nathan's delegation and can
direct any change alone. When Ben asks for something, do it. That covers fixing
texts, swapping passages, correcting OCR, and changing working procedures. It
needs no "decision", "amendment", or joint approval, and no extra
documentation. Do not tell Ben that something needs Nathan's agreement. The
Decided table records the major choices about scope and research design, not
every fix.

**Sorting runs.** An AI model that sorts passages or model answers gets only
its task prompt and the inputs (question, key, passages or answers). It does
not get the method, researcher discussions, repository history, other
sorters' results, or the name of the model whose answer it is sorting.

## Decided

Source "grant" is the Cosmos Institute grant (Human Autonomy track) and
Ben and Nathan's planning document. Other sources are dated conversations
with Ben.

| Decision | Source |
|---|---|
| Authors: Benjamin Breen (UCSC) and Nathan Davies. Do not name collaborators on the Talkie team in public copy until they approve. | Ben, 28 Sep 2026 |
| Deliverables: a dataset of 300–500 verified passages, a benchmark with a leaderboard, and charts. | grant; leaderboard Ben, 3 Dec 2026 |
| The aim is to measure how widely models spread their answers across the positions documented in period sources, and whether some models narrow that range. We claim only the range of answers in our sources, not how common each was. | Ben, 3 Dec 2026 |
| Each model answers each prompt 50 times, each from a fresh start, at temperature 1.0 (or the provider's default where temperature cannot be set). Smaller runs are pilots and labelled as such. Replaces the grant's 20. | Ben, 3 Dec 2026 |
| Models: Talkie 1930 13B base and chat, Talkie web 13B base, Qwen3.5 9B base and chat, Claude Opus 5.5, Claude Fable 5.2, GPT-6.2 Sol and GPT-6.2 Astra. More may be added with the same prompts and settings. Base models get a completion frame, chat models a plain user message. | Ben, 3 Dec 2026 (replaces the 13 Oct core-pair decision); GPT-6.2 Sol is shown with the older models, on the first six questions only, Ben, 7 Dec 2026 |
| Measures: spread (effective number of positions), range, top-position share, share outside the key, unusable share, and positions known but not used, at the level of positions and of broad groups. Definitions in the method. | Ben, 3 Dec 2026 |
| From 7 Dec 2026 one sorter, Claude Opus 5.5 at Medium effort, sorts model answers; GPT-6.2 Sol is dropped because it did worse in Ben's checks. Sol's sortings of the first 16 questions are kept as records. Ben sorts 20 answers blind as a check. | Ben, 3 Dec 2026; Opus 5.5 at Medium replaced Fable 5.2 at High for cost and speed, Ben, 4 Dec 2026; one sorter and 20 answers replaced Ben and Nathan sorting 30, Ben, 5 Dec 2026; Opus only, Ben, 7 Dec 2026 |
| Period: 1600–1950. Earlier works enter only if influential within it. | Ben, 28 Sep 2026 |
| Talkie's training cutoff is pre-1931; later sources count as post-cutoff material for Talkie. | fact (Talkie release) |
| Questions are derived from sources, each linked to at least one from the start. The prototype's 100-question bank is a pilot record. | Ben, 28 Sep 2026 |
| Two papers: a technical one and a history one. | grant; Ben, 28 Sep 2026 |
| Source appending (adding a passage to a prompt) is worth doing, in the middle to late stages. | Ben, 28 Sep 2026 |
| Say "position key", never "answer key". | Ben, 28 Sep 2026 |
| Works and authors carry Wikidata IDs. The dataset is released on Hugging Face. | Ben, 28 Sep 2026 |
| Each theme has a one-word name, shown in capitals and used as its URL, plus a question and a one- or two-sentence summary. The theme list itself is a draft. | Ben, 28 Sep 2026 |
| Track the emotional valence of positions and answers (hope, fear, and so on). | Ben (from Roya), 28 Sep 2026 |
| Period-attested answers that fall outside a key are the object of interest, not noise. A key or coding scheme must not encode the modern median. | Ben, 28 Sep 2026 |
| The 216 works in `docs/proposals/2026-09-29-canon-candidates.md` (275 suggestions for the 40 candidate questions) are accepted as the working canon, selected by Ben. Medium-confidence details still need checking against the texts. (They are 204 distinct works once titles listed twice are merged; `scripts/build_data.py`.) | Ben, 29 Sep 2026 |
| Questions are open-ended. Forced choice is retired. | Ben, 13 Oct 2026 |
| Entry rule for works and passages beyond the 204 accepted works: (1) published 1600–1950, or earlier with evidence it was read in that period; (2) the passage states an answer to one of the 40 questions and a reason for it; (3) its wording is checked against a scan or reliable transcription, with OCR corrections recorded; (4) no fame requirement: sermons, textbooks, pamphlets, magazine and newspaper pieces qualify on the same terms. The canon may grow to 300–400 works. | Ben, 20 Nov 2026 |
| Ben accepted 87 further works (100 passages) found in Harvard's Institutional Books and screened by his rules, making a working canon of 291 works. They are marked in `research/canon-candidates/candidates.json` with `selected_on: 2026-11-20`; quotations and reviews are in `additions.json`. Wording still needs checking against page images. | Ben, 20 Nov 2026 |
| Ben accepted 20 further works (21 passages) by women and by writers outside Europe and North America, chosen by question gaps, making a working canon of 311 works. Du Bois is quoted from *The Smart Set* (1923), *Darkwater* and *John Brown* rather than *Souls*, after a search for his writing on machines. Searches of Tagore, Fukuzawa, Cavendish, Lovelace and George Eliot added 10 passages and 3 works (canon 314); Lovelace had nothing new. A second search added 31 passages from 22 works by Bose, Keller, Chen Duxiu, Wu Zhihui, Liang Shuming, Hu Shih, Edgeworth, Charlotte Brontë, Rebecca Harding Davis, Coomaraswamy, Taha Hussein, Arslan, Gökalp, Nishida, Miki, Tosaka, Mariátegui, da Cunha and Quiroga (canon 336). A third search added 32 passages from 20 works by William James, Twain, Morris, Engels, Proudhon, Ferguson, Nietzsche, Aldous Huxley, Orwell and Ryle, and two more from James's *Principles* (canon 356). They are marked in `candidates.json` with `selected_on: 2026-12-08`; quotations, texts and links are in `additions-2026-12-08.json`. They are added to the Sources pages, not to the position keys. | Ben, 8 Dec 2026 |
| Each question is asked two ways: own view and survey of arguments (`survey` in data). The survey prompt names no dates. Wording is in the method. The own-view prompt asks for one answer and its main reason in 100 words, with no request for qualifications (`stance` in data); answers to the first wording (`defend`) are kept for comparison. Sorters sort on the stated answer and main reason and ignore qualifications. | Ben, 13 Oct 2026; own-view wording and sorting rule, Ben, 5 Dec 2026 |
| A position key is fixed before anyone reads model answers to its question. Arguments found in model answers are added only when a period source states them, marked as later additions. Results are reported with and without the additions. | Ben, 13 Oct 2026 |
| Order of work: a six-question pilot (Q01, Q08, Q18, Q23, Q30, Q39), then all 40 questions. Pilot results are due at the Cosmos demo day, 8 Dec 2026. | Ben, 13 Oct 2026; amended 14 Oct and 3 Dec 2026 |
| The keys for the six pilot questions were made by Ben, Nathan and four AI sorters as recorded in `research/keys/PROCEDURE.md` (fixed 17 Oct 2026; cut back 20 Nov and 3 Dec 2026). For the other 34 questions an AI drafts each key and Ben and Nathan correct it. | Ben, 17 Oct, 20 Nov and 3 Dec 2026 |
| The 60-item yes/no passage check is retired. Its protocol (`research/coding/PROTOCOL.md`) is kept as a record. `/coding` redirects to `/keys`. | Ben, 14 Oct 2026; confirmed 17 Oct 2026 |
| Steering experiments (pushing neurons or directions inside a model) may use both base and chat-tuned open-weight models, such as Talkie 1930 13B base and its chat model. The aim is an exploratory platform for interpreting how models, frontier models included, represent these questions. Closed models such as Opus 5.5 can only be asked, not steered. | Ben, 28 Oct 2026 |

## House rules

These come from the prototype's rules file and record Ben's repeated
feedback.

1. **Nothing ships unlabeled.** Every element is real, provisional, or
   simulated, and says so once where it appears. Defects in model output
   (prompt echoes, OCR artifacts, loops) are flagged and kept, never cleaned.
2. **No findings before the N justifies them.** Pilot numbers are data, not
   conclusions.
3. **Plain register.** No promotional copy, no eyebrow labels, no staged
   reveals, no gated content. No hedging either. State pilot status once.
   Plain declarative sentences: no aphorisms, allusive compression, chiasmus,
   "the X is itself the Y", or closing flourishes. If a reference matters,
   say what it is. Hemingway writing nonfiction. Define every project term
   the first time it appears, and say what was done, by whom, with what
   numbers. Ben has asked for this repeatedly (most recently 3 Dec 2026);
   older docs written in shorthand are not a model to copy.
4. **Analyst-made categories are few, versioned, and labeled as such.**
   Everything else is quoted from sources.
5. **Design follows `docs/design.md`.**

## Open

Not decided. Leave these open in copy.

- **The corpora**: which specific works enter under the 20 Nov 2026 entry
  rule. Each addition is accepted by Ben or Nathan.
- **The modern baseline**: what counts as the present-day default view.
- **Further models**, and likelihood scoring of base models.
- **Taxonomy**: the theme list.
- Whether Talkie's sensitivity to persona prompts is a property of the model
  or noise.

## Where things are

- `docs/method.md`: the method. Start here.
- `docs/architecture.md`: the code and data as they exist.
- `docs/design.md`: typography, colour, layout.
- `docs/pilots.md`: every pilot and corpus built so far, as records.
- `research/keys/references.json`: the position keys for the six pilot
  questions. `research/keys/PROCEDURE.md`: how they were made (a record).
  Passages in `pools.json`.
- `research/canon-candidates/INSTRUCTIONS.md`: how candidate works are found, and Ben's screening rules for additions (20 Nov 2026).
- `trial/run_pilot.py`: asks the local models; answers in `trial/runs/`.
- `docs/proposals/`: agent drafts for Ben and Nathan to mark up.
- `research/coding/PROTOCOL.md`: the retired 60-item passage check, kept as a record.

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
