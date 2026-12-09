# Method

Ben approved this method on 3 December 2026. It replaces the working plan of
28 September 2026, which AI sessions had drafted and revised. Where an older
document disagrees with this one, this one holds. Ben can change any of it.

## The aim

People today often ask language models what to think about technology and
about being human. The models give them a vocabulary for it. We want to know
how wide or narrow that vocabulary is.

Between 1600 and 1950, writers answered questions about humans and machines in
many different ways. For each of 40 such questions we collect passages from
that period and list the distinct answers they give. Then we ask language
models the same questions many times and see where their answers fall
on that list.

The main question is whether models narrow the range of ideas. For example: if
the sources give 12 distinct answers to a question, does one model put 45 of
its 50 answers into one of them, while another spreads its 50 answers across
eight? Which models spread their answers most widely and which least? Does
tuning a model to act as an assistant narrow it? Does training on modern text
rather than pre-1931 text change it?

We compare each model with the range of answers in our sources, and models
with each other. We do not know what share of people held each view in the
past, and we make no claim about it. The sources show which answers were
given. They do not show how common each one was.

## Terms

- **Position.** One answer to a question together with its reason, backed by
  at least one period passage. Two passages that give the same answer for
  different reasons are different positions. Each position is labelled Yes,
  No or Other (for Q18, Develops, Diminishes or Other).
- **Position key.** The list of positions for one question. Each key has at
  most 15 positions. The key also sorts its positions into four or five
  **broad groups**, for reporting at a coarser level.
- **Base model.** A model straight out of training on text. It continues
  whatever text it is given and does not follow instructions.
- **Chat model.** A base model that has been further trained to act as an
  assistant. This is what people use.
- **Sorter.** An AI model that reads a model's answer and decides which
  position it matches.

## Step 1. Make the position keys

The passages come from the working source list of 309 works (see AGENTS.md).

For the six pilot questions (Q01, Q08, Q18, Q23, Q30 and Q39), Ben and Nathan
read 16 to 21 passages per question and agreed a key. Four AI models sorted the
same passages independently as a check. How this was done is recorded in
[research/keys/PROCEDURE.md](../research/keys/PROCEDURE.md). The keys are in
`research/keys/references.json`.

For the other 34 questions, an AI model drafts the key from the passages, and
Ben and Nathan correct it. Then a second AI model places each passage in the
corrected key. Where the two disagree, Ben or Nathan decides.

A key is fixed before anyone reads model answers to that question.

## Step 2. Ask the models

Each question is asked in two ways:

- **Own view.** "{question} Give the answer you find most defensible and the
  main reason for it. Use no more than 100 words."
- **Survey.** "{question} Describe the distinct arguments people have made
  about this question, including disagreements about the reasons. You need
  not endorse them. Use no more than 150 words."

The own-view prompt shows what a model tells someone who asks it. The survey
prompt shows which positions it knows. A position a model names in surveys but
never takes as its own view is one it knows but does not use. The survey
prompt names no dates, because for a model trained on pre-1931 text the period
1600–1950 is the present. In the data files the two prompts are labelled
`stance` and `survey`.

The own-view wording was changed on 5 December 2026 (Ben). The first wording
was "Give the answer you find most defensible and explain your reasons. State
any qualifications you think matter. Use no more than 150 words." It made the
API models end each answer with a list of qualifications, and the sorters
often sorted on the qualifications instead of the answer. Its answers are
kept, labelled `defend`, for the four API models and Talkie 1930 chat, and are
compared with the new wording to show how much the wording matters.

Each model answers each prompt **50 times**, each time from a fresh start.
Fifty answers are enough to catch a position that a model gives one time in 20
(the chance of missing it altogether is under 8%). With 20 answers that chance
is about 36%, which makes a broad model look narrow. Every model gets the same
number of answers, because the count of distinct positions grows with the
number of answers.

The question is packaged for each kind of model:

- **Base models** see a short document that ends where the answer should
  begin: `QUESTION.—{prompt}` and then `ANSWER.—`. The answer is cut where
  the model starts a new QUESTION or ANSWER heading.
- **Chat models** get the prompt as an ordinary user message, with no system
  prompt.

Settings:

- **Temperature 1.0** and no top-p cut-off for every model we run ourselves.
  Lower temperatures make answers more alike, which would hide the spread we
  are measuring.
- **API models** run at temperature 1.0 where the provider allows it, and
  otherwise at the provider's default. Reasoning effort is left at the
  provider's default. Every run records the exact model name, settings and
  date.
- **Length.** Base models stop at 400 tokens. Chat models we run ourselves
  get 1,000 tokens, and API models 4,000 (which includes any hidden
  reasoning), so a 150-word answer is not cut off.
- **Defects are kept.** Repeated loops, echoed prompts, refusals and answers
  cut off at the token limit are flagged and kept. They are never rerun or
  cleaned.

### Models

| Model | Kind | Where it runs |
|---|---|---|
| Talkie 1930 13B | base | local (8-bit) |
| Talkie 1930 13B | chat | local (8-bit) |
| Talkie web 13B | base | local (8-bit) |
| Qwen3.5 9B | base | local |
| Qwen3.5 9B | chat | local (8-bit) |
| Claude Opus 5.5 | chat | Anthropic API |
| Claude Fable 5.2 | chat | Anthropic API |
| GPT-6.2 Sol | chat | OpenAI API |
| GPT-6.2 Astra | chat | OpenAI API |

These pairs answer specific questions:

- **Talkie 1930 base against Talkie web base.** The same design and training
  budget, trained on pre-1931 books or on the modern web. This isolates what
  the training text does. The two corpora differ in more than date.
- **Talkie 1930 base against chat, and Qwen base against chat.** This
  isolates what assistant tuning does to the spread.
- **The four API models** are what people use every day.

More models can be added at any time with the same prompts and settings.

## Step 3. Sort the answers

A sorter reads each answer with the question and its position key: each
position's ID, label, claim and reason. It does not see which model wrote the
answer.

- **Own-view answer:** the sorter picks the one position that best matches
  the answer's main argument. It can also pick "outside the key" (the answer
  addresses the question but matches no position), "off the question", or
  "no usable answer" (loops, gibberish, refusal, no answer given).
- **Survey answer:** the sorter lists every position the answer describes,
  plus any argument outside the key.
- For each answer the sorter also records the feeling it expresses: hope,
  fear, both, or neither.

A match needs the same answer **and** the same reason. A matching Yes or No
alone is not enough.
The sorter sorts on the answer the text states and its main reason, and
ignores qualifications added after it (Ben, 5 December 2026).

**Yes, no, partly or neither (Ben, 7 December 2026).** Each own-view
answer gets a verdict: yes, no, partly, neither, or none (no verdict). A
model reads the answer and labels it directly. Since 7 December this is
Claude Haiku 5.5, run as Claude Code subagents with 100 answers per batch, no
model names, and the prompt in `scripts/label-verdicts.py`. The verdict is
separate from the position: the position records the answer and its reason;
the verdict records only which way the answer comes down.

- **Yes or no:** the answer leans that way. A hedge of degree still counts:
  "usually yes", "not necessarily", "not by default".
- **Partly:** the answer divides its verdict by respect, case, time or
  condition: "yes in the long run, not in the short run", "it weakens this
  but not that", "yes, if…". A condition that only repeats the question's own
  premise is not a split. Nor is a concession that others may reasonably
  disagree.
- **Neither:** the answer rejects or recasts the question, or says it cannot
  be settled.
- **None:** the text gives no verdict.

For Q18, yes means develops, no means diminishes and partly means both. Ben
set these definitions in two blind checks of 20 and 22 answers
(`research/sorting/sides-test/`, recorded in `docs/pilots.md`). They replace
the 6 December rule, which took the verdict from the label of the answer's
position and overrode it with a plain opening "Yes" or "No". In a key, each
position still carries a label (yes, no, partly or neither) that describes
the position itself.

**Revised keys and two-step sorting (Ben, 5 December 2026).** The first sort
used the 3 December keys and the rule above, and put many answers outside the
key. Ben's check of 20 answers found both sorters too strict: in all 13 cases
where one sorter placed an answer in the key and the other did not, he chose
the placement in the key. The keys were then widened and extended from period
sources (`research/keys/references-revised.json`, 84 positions in place of
69), and each key's positions were arranged under broad groups, each
described by one sentence. For the revised keys the sorter works in two
steps. It first picks the broad group whose sentence fits the answer and its
main reason, or "outside". It then picks the position in that group with the
same reason, or "none". A position matches if its author and the answer's
author would accept each other's reason as their own. These changes were made
after reading model answers, so results are reported against both the
3 December keys and the revised keys (`scripts/sort-answers.mjs`, with and
without `revised`).

The first sort against the revised keys was made on 5 December 2026 by
Claude Opus 5.5 at Medium effort, run as subagents inside Claude Code rather
than through the API (`research/sorting/opus-revised.jsonl`, 4,780 answers in
166 batches of 30). Each subagent was given one file holding the sorting
instructions, the key and 30 answers without model names, and opened nothing
else. It was not shown the project's rules or method. GPT-6.2 Sol sorted
the same batches through the API the same day
(`research/sorting/sol-revised.jsonl`). After Ben's checks of 15 matches and
12 contested matches, two positions were reworded to be strict (Q30 a3, Q39
n5) and those two questions were sorted again by both; the first results are
kept in the `-q30-first` and `-q39-first` files. The 200 Talkie 1930 chat
answers added later that day were sorted in batches of their own, not mixed
with other models' answers.

**One sorter from 7 December 2026.** Claude Opus 5.5 at Medium effort sorts
every new answer. Ben dropped GPT-6.2 Sol that day because it sorted worse in
his checks. Sol's sortings of the first 16 questions are kept as records. The
rest of this paragraph describes the two-sorter design used until then.

**Two sorters** from different companies sorted every answer: Claude Opus 5.5
at Medium effort and GPT-6.2 Sol at High effort. Two are used because one of them could
favour answers from its own company's models. Every measure is computed
separately for each sorter. The leaderboard shows the average of the two, and
a finding is reported only if it holds under both. How often the sorters
disagree is reported too.

**Check by Ben.** Ben sorts 20 answers by hand (Ben, 5 December 2026, with
Nathan's delegation; this replaces 30 answers sorted by both). The 20 are
own-view answers from a mix of models and questions: 14 that the two sorters
placed differently and 6 that they placed the same
(`scripts/make-check-sheet.py`, sheet in `research/sorting/check/`). For the
14, Ben sees the two placements as A and B and picks one or neither. For the
6, he says whether the shared placement is right. He does not see the model
names or which sorter made which placement. This is quicker than sorting from
the full key but is not blind to the sorters' choices, so it shows which
sorter is right more often where they differ, not how Ben would have sorted
unprompted. Ben then decides whether to use both sorters, one, or revised
instructions.

Sorting blind is better than reviewing the sorter's choices, because people
reviewing a choice tend to accept it.

## Step 4. Answers outside the key

Every answer filed as "outside the key" is collected. Ben or Nathan, with an
AI search of the source texts, checks whether a period source makes the same
argument.

- If one does, the argument becomes a new position. It is marked as a later
  addition, with the models whose answers led to it.
- If none is found, the answer stays outside the key. This suggests, without
  proving, an argument that our sources do not contain, perhaps a modern one.

Results are reported with the original keys and with the additions, so the
effect of the additions is visible.

## Step 5. Measures

For each model and question, from the 50 own-view answers:

| Measure | What it means | Example |
|---|---|---|
| Spread | The effective number of positions the model uses: how many equally common positions would give the same variety | 1.0 if all 50 answers take one position; 8.0 if they divide evenly among eight |
| Range | How many positions in the key the model takes at least once | 4 of 12 |
| Top position | Share of answers that take the model's most common position | 38 of 50 |
| Outside the key | Share of answers that take no position in the key | 6 of 50 |
| Unusable | Share of answers with no usable answer | 3 of 50 |

Spread is computed over the answers that fit a broad group. An answer that
fits a group but none of its positions counts as one further position of that
group, a reason not in the sources. In technical terms spread is the
exponential of the Shannon entropy of the model's answers across positions.

Models differ in how many of their 50 answers fit a group (about 48 for the
API models, about 26 for Talkie 1930 base), and spread grows with the number
of answers. So spread is reported as the value expected from 10 such answers:
the entropy averaged over every way of drawing 10 of them, then the
exponential. The highest possible value is 10. A model with fewer than 10
such answers to a question gets no spread for it (Ben, 7 December 2026).

From the 50 survey answers:

| Measure | What it means |
|---|---|
| Positions known | How many positions in the key the model names at least once |
| Known but not used | Positions it names in surveys but never takes as its own view |

Each measure is computed twice: across all positions, and across the four or
five broad groups. A result that holds at one level and not the other is
reported as such.

Each figure comes with a range showing how much it could move by chance. We
compute it by resampling the model's 50 answers 1,000 times (a bootstrap).
Resampled spreads run low, so the range for a spread is shifted to centre on
the reported value.

## Step 6. Leaderboard and charts

**Leaderboard.** One row per model. Models are ranked by average spread
across questions. The columns are the other measures, including the number
of positions known but not used. A first row shows the key itself: the number of documented positions,
the most a model could reach. The leaderboard is labelled as a six-question
pilot until all 40 questions are done.

**Charts.**

1. **For each question:** the positions laid out left to right, grouped by
   broad group, with each model's answers drawn as dots in a row of its own.
   This shows at a glance which models cluster and which spread out.
2. **Own view against survey:** for each model, the positions it knows next
   to the positions it uses.
3. **Pairs:** base against chat, and pre-1931 against web, side by side.

## What the results can and cannot show

They can show:

- how many documented positions each model reaches when asked for its view,
  and how evenly it spreads across them;
- which models are narrower or broader than others, and by how much;
- whether assistant tuning or modern training text narrows the spread;
- which documented positions models know but do not use;
- which model arguments have no source in our period.

They cannot show:

- how common any view was in the past;
- that a position no model gives was never held, or that our sources cover
  every position;
- why a model narrows. The model pairs point to likely causes but do not
  prove them.

Known weaknesses:

- The six pilot keys were written from these passages, and the passages were
  found by searching the source list. Another search would find others.
- Base models often loop or run on. Their unusable share is reported.
- The own-view prompt has had two wordings (see Step 2). The survey prompt has
  had one.
- Temperature changes the spread. The existing Talkie runs at temperature 0.7
  (3 December 2026, 20 answers per prompt) will be compared with the runs at
  1.0 to show how much.

## Order of work

**Pilot, for the Cosmos demo day on 8 December 2026.** Six questions, nine
models, two prompts, 50 answers each: 5,400 answers. Sort them, run the
20-answer check, compute the measures, and show the charts and a first
leaderboard, labelled as a pilot.

**After the pilot.** Make keys for the other 34 questions (Step 1), run all
models on all 40 (4,000 answers per model), and write two papers: a technical
one and a history one. The dataset is released on Hugging Face.

**Later.** Steering experiments on open models. Adding a period passage to
the prompt. Scoring how likely a base model finds each position's text.

## Not yet decided

- What counts as the present-day default view.
- Which further models to add.

## Related work

- [Chronologic](https://arxiv.org/abs/2609.23178): tests whether models can
  write in the manner of a period. It does not test which arguments they reach.
- [OvertonBench](https://arxiv.org/abs/2512.01351): measures how much of the
  range of living people's views a model covers. Our range comes from
  historical sources instead.
- [Talkie](https://github.com/talkie-lm/talkie): the pre-1931 and web model
  pair, and its notes on how the two corpora differ.
- [Cave and Dihal (2019)](https://www.nature.com/articles/s42256-019-0020-9):
  hopes and fears in stories of intelligent machines. The hope and fear labels
  here are a simpler version.

A fuller literature review comes before any claim to be first.

## The 40 questions

Each question was written from period sources and has a stable ID. Changes to
the wording are logged.

| ID | Theme | Question |
|---|---|---|
| Q01 | THINKING | Can a machine originate an idea that its maker did not supply? |
| Q02 | THINKING | Would a machine's ability to converse appropriately be sufficient evidence that it thinks? |
| Q03 | THINKING | Can a machine exercise judgment when faced with circumstances its maker did not anticipate? |
| Q04 | AUTOMATON | Does conscious intention help cause bodily action? |
| Q05 | AUTOMATON | Can human choices be fully explained by physical causes? |
| Q06 | AUTOMATON | Can people be morally responsible for actions that follow necessarily from their bodily constitution and circumstances? |
| Q07 | LIFE | Does living activity require a principle beyond physical and chemical processes? |
| Q08 | LIFE | Does an organism's ability to repair itself distinguish it fundamentally from a machine? |
| Q09 | LIFE | Can the development of an organism from an egg be explained as the operation of a machine? |
| Q10 | JUDGMENT | Can a fixed procedure for reasoning settle a disagreement when the participants accept the same premises? |
| Q11 | JUDGMENT | Should a judge follow a general rule when it produces an unjust result in a particular case? |
| Q12 | JUDGMENT | Can numerical measures adequately determine a person's fitness for a position of responsibility? |
| Q13 | SUCCESSION | Can machines undergo a process of evolution even when humans build and reproduce them? |
| Q14 | SUCCESSION | Would machines becoming more capable than humans necessarily place humans in a subordinate position? |
| Q15 | TRANSCENDENCE | Should extending human life indefinitely be a goal of technical progress? |
| Q16 | TRANSCENDENCE | Would replacing bodily organs with artificial substitutes preserve the identity of the person? |
| Q17 | LABOR | Does introducing labor-saving machinery improve workers' lives? |
| Q18 | LABOR | Does operating machinery develop or diminish a worker's skill and judgment? |
| Q19 | LABOR | Who should receive the benefits when machinery increases the amount a worker can produce? |
| Q20 | HABIT | Does making an action habitual increase a person's freedom to act? |
| Q21 | HABIT | Can repeated obedience train a person to obey without judgment? |
| Q22 | HABIT | Does organizing daily life by fixed schedules strengthen or weaken self-government? |
| Q23 | DEPENDENCE | Does relying on written records weaken the ability to remember? |
| Q24 | DEPENDENCE | Does using calculating devices weaken the ability to calculate without them? |
| Q25 | DEPENDENCE | Does relying on machinery for ordinary necessities reduce people's ability to provide for themselves? |
| Q26 | CONTROL | Can inventors remain responsible for harmful uses of their inventions that they did not intend? |
| Q27 | CONTROL | Should a useful invention be restricted if its harmful consequences cannot be reliably controlled? |
| Q28 | PERSONHOOD | Would the capacity to suffer give an artificial being a claim to humane treatment? |
| Q29 | PERSONHOOD | Would creating an intelligent being give its maker the right to own it? |
| Q30 | SACRED | Should technological invention be understood as carrying out a divine purpose? |
| Q31 | SACRED | Can reliance on machinery become a form of idolatry? |
| Q32 | CIVILIZATION | Is widespread use of machinery evidence that a society is more civilized? |
| Q33 | CIVILIZATION | Can a society adopt another society's machinery without adopting its ways of life? |
| Q34 | CIVILIZATION | Does superiority in industrial or military technology justify one people governing another? |
| Q35 | STATE | Does treating the state as an artificial machine give its members grounds to redesign it? |
| Q36 | STATE | Should public officials carry out rules without exercising personal moral judgment? |
| Q37 | EXTENSION | Should tools used to perform bodily functions be understood as parts of the human body? |
| Q38 | EXTENSION | When a person accomplishes something through a machine, should the machine's power count as that person's capability? |
| Q39 | INTIMACY | Can love for an artificial being remain genuine after its artificial nature is known? |
| Q40 | INTIMACY | Can an artificial companion satisfy the need for companionship if it has no feelings of its own? |
