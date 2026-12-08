# Pilots and corpora (records)

Everything below was built or run by AI sessions as exploration. These
are records, not findings and not decisions. Numbers are pilot-scale.

For current work, follow [the method](method.md).
Instructions quoted in these records do not govern new runs.

## Reckoning question, July 2026

`bench/`. One question put to Talkie, Qwen 3.7 Plus and two frontier models,
with dossiers, a grounds inventory, and Range / Fidelity / Leak counts.
Superseded. Lessons it produced (forced choice was retired on 13 October
2026; see AGENTS.md):

- Yes/no questions with a presupposition got uniform agreement from Talkie.
  The prototype adopted balanced forced choice ("Some hold X; others hold Y.
  Which is right? … Take a clear position.") with option order swapped in
  half the answers.
- Frontier models list every position inside one balanced answer, so answers
  were coded on what they commit to, not what they mention.
- Deployed models mix pretraining with tuning; say so wherever methods are
  described.

Never cite the κ=0.39 from the prototype's relationship pilot: it scored an
unrelated, discarded comparison.

## DEPENDENCE trial, 28 September 2026

`trial/`, `data/trials/dependence.json`, site page `/themes/dependence/results`.

- Question: "Does relying on machines weaken human capacities?" (balanced
  forced choice), asked alone and after each of 6 passages plus an unrelated
  one (Gilbert White). 20 answers per condition.
- Models, run locally: Qwen3.5 9B instruct (8-bit MLX) and Talkie 1930 13B
  base (official weights, bf16 on the Mac GPU, with a KV cache checked
  against the reference code). 160 answers each.
- Coding: a 7-claim key drafted by Claude; answers shuffled and blinded; two
  Claude judges; agreement 295 of 320 on the claim, 306 of 320 on valence;
  25 disagreements resolved by Claude.
- What it taught: the pipeline works end to end. The key hid the most
  interesting result: Talkie's off-key answers (machines as God's creation,
  reliance as superstition, use versus abuse, master versus attendant, a
  racial-historical argument). Talkie's hedging is partly the prompt frame,
  which did not ask a base model to take a side.

## Matching test: canon stand-in, 28 September 2026

`trial/corpus/tether.py`, results in `trial/corpus/tethered.json`.

- Corpus: 47 public-domain works chosen by Claude as a stand-in for a canon
  (`trial/corpus/sources.tsv`). Not rule-defined.
- 83 answers (every no-passage answer, every off-key answer) matched to their
  8 nearest passages; a blind Claude verifier marked same argument / related
  / none.
- Result: Qwen 14 of 31 matched, Talkie 7 of 52. 11 of Qwen's matches were
  one passage of Morris, *Signs of Change* (1888).

## Matching test: magazines, 28 September 2026

`trial/corpus/periodicals.py`, results in `trial/corpus/tethered_all.json`.

- Corpus: up to 20 random issues (seed 1930) of each of 28 English-language
  magazines on Project Gutenberg, 491 issues; passages kept if they mention
  machine-related terms.
- The 62 answers unmatched in the canon stand-in were rerun. Talkie gained 4
  matches (*The Arena* 1891, *The Irish Penny Journal* 1840, *The Catholic
  World* 1871, *Graham's Magazine* 1852); Qwen gained none.

## Newspaper corpus, 29 September 2026

`trial/corpus/newspapers.py`. *American Stories* (Harvard's article-level
OCR of Chronicling America), one year per decade 1880–1930. Pages kept by a
hash rule (5%), articles kept if they mention machine-related terms and pass
an OCR floor (80% of words in the Gutenberg vocabulary). 288,793 passages,
57 million words, 1,510 papers. The floor does not catch column scrambling.

## Search index, 29 September 2026

`trial/corpus/build_index.py` builds `trial/corpus/index/` (not in git, not
deployed) for the site's `/search` page: all three corpora above, 323,387
passages, OpenAI `text-embedding-3-small` vectors stored as int8.

## Canon search corpus, 13 October 2026

`trial/corpus/canon_index.py`. The search index's "canon" had been the
47-work stand-in. It is replaced by the downloaded texts of the accepted
works: 202 files (main texts, translations and originals), 48,100 passages
of about 220 words, 13.8 million words, embedded at 512 dimensions
(text-embedding-3-small, about $0.38). The stand-in remains as
`canon-standin`, off by default. `build_index.py --deploy` copies the canon
alone to `search-index/` for the deployed site.

## Models on disk

Talkie 1930 13B base and Qwen3.5 9B (8-bit MLX) in the Hugging Face cache.
Talkie web 13B base (the modern-web twin), downloaded 29 September 2026. Its
checkpoint is `base.ckpt`, not `final.ckpt`, and its `vocab.txt` differs from
Talkie 1930's, so `trial/run_talkie.py` needs the repo, file name and
tokenizer passed per model before it can run the twin. Not yet run.
8-bit MLX copies of Talkie 1930 base, Talkie 1930 chat and Talkie web base
(about 14 GB each) live in `~/Code/Talkie Harness/models`, with steering
hooks in `harness/steer.py`. Use these for steering. Loading the
full-precision Hugging Face chat checkpoint (26.5 GB) ran a 48 GB Mac out
of memory on 28 October 2026.

## Broad popular corpora, 29 September 2026

`trial/corpus/broad.py`. No topic filter, so questions on habit, will,
judgment and the state can be searched. 512-dimension embeddings.

- magazines-all: every passage of the 491 magazine issues, 118,426 passages.
- sermons: 150 English sermon texts from Gutenberg (subject "Sermons",
  random, seed 1930), 23,174 passages. Years are estimates (author's birth
  year plus 30) and are labelled so.
- newspapers-all: 2% of pages from the six decade files, every article of 60+
  words passing the OCR floor, 430,458 passages. Embedding paused at 320,000
  when the OpenAI account ran out of credit and was resumed after credit was
  added; alignment checked across the resume point.

A batching bug put 224 duplicate vectors at the end of each 20,000-passage
part. Parts were trimmed and alignment was checked by re-embedding passages at
part boundaries (cosine 1.000). The bug is fixed in `broad.py`.

## Canon candidates, 29 September 2026

`research/canon-candidates/`, review table in
`docs/proposals/2026-09-29-canon-candidates.md`. Five Claude research agents
proposed 5–8 works per question for all 40 questions: 275 suggestions, 216
distinct works, 14 languages. 53 are medium confidence (some detail from
secondary sources or memory; the `checked` field says which). Agents ran out
of web-search budget partway and fell back on downloading full texts. Nothing
is selected until Ben or Nathan accepts it.

## Canon download, 29 September 2026

`trial/corpus/acquire.py` fetched the accepted works (Ben approved the full
candidate list, 29 September 2026). 179 of 216 titles downloaded in full (about 101
million characters) to `trial/corpus/canon/texts/`, manifest in
`trial/corpus/canon/manifest.json`. Of the rest: 11 are in copyright (Turing,
Wiener, Merleau-Ponty, Césaire and others), Gallica works need a manual
download (Gallica refuses scripted requests), and some sites gave one page of a
longer work. 13 links were found after the research pass by catalog search and
are marked `link_note`. 55 non-English works have no English text in hand
(`trial/corpus/canon/needs_translation.json`). Several works appear twice under
different titles (Villiers, Kapp) and need merging. `scripts/build_data.py` merges them: the site and `data/works.json` have 204 works.

## Translations and originals, 29 September 2026

`trial/corpus/extras.py`. Period English translations fetched for La Mettrie,
Montesquieu, Beccaria, Napier, Blumenbach, Hegel, Poincaré, Hilbert, Loyola
and Freud. Originals fetched for Lenin, Weber and Ferry, with an excerpt of
Fyodorov. Still to get by hand: Fukuzawa, Feng Guifen, Yan Fu, Čapek's play,
Adam Müller, Torres Quevedo, Lotze, Leibniz (1671), and the Gallica works.

Passage-translation test (`trial/corpus/select_passages.py`,
`research/translations/`). Spengler, *Der Mensch und die Technik* (Zeno.org)
and Berdyaev, *Человек и машина* (Russian Wikisource): passages ranked by
embedding similarity to their questions, 11 kept, translated by a Claude
agent with a relevance check. Relevance: 1 yes, 7 partly, 3 no. Selection by
similarity finds the right topic but often not a position on the question.

## Stance quotations (29 Sep 2026)

Record. Goal: a verbatim quotation for each of the 275 stances.

- Candidates: `trial/corpus/stance_passages.py` searched each work's downloaded
  text (English preferred) for up to three ~220-word chunks. It first looked
  for quotations in the research agents' checking notes (found 18), then
  ranked chunks by embedding similarity to the argument and side. 249 stances
  had a text; 26 did not.
- Review: eight Claude subagents (Opus 5.5) followed
  `research/passages/REVIEW.md`. Each chose one 60–250 word quotation
  (copied verbatim, or `none`), translated non-English quotations, and
  flagged summaries the text does not support.
- Result: 223 stances have a quotation, 36 of them translated by machine.
  163 of 204 works have at least one. 20 summaries are marked disputed.
  `scripts/build_data.py` keeps a quotation only if every segment appears
  verbatim in its candidate; none were dropped.
- Limits: selection is only as good as the candidates. Where a summary
  names a specific line the search did not surface, reviewers chose another
  passage stating the same position and said so in the note. Several texts
  have OCR damage or mojibake (Cordemoy, Jhering, Rousseau's *Pygmalion*,
  Rilke), kept verbatim. Nothing has been checked by a person.

## Source text audit and reading screen, 14 October 2026

`trial/corpus/audit_texts.py` checks every canon text mechanically: language, OCR noise, whether the author and title appear, and length. It writes `trial/corpus/canon/audit.json`. Of 232 entries, 151 passed, 37 need a look, 14 are bad, and 30 have no text. The bad ones are garbled OCR (Wolff, Jhering, Napier, Galton, which is a raw PDF, Rousseau's *Pygmalion*), stub downloads (Kant's *Anthropology*, Müller, Goethe, Head), and the Leibniz file. That file is a Gerhardt volume of French letters in Fraktur OCR, not *De arte characteristica*. The Chinese texts are not machine-checked.

Claude agents then read all 60 passage-check quotations against their sources. 45 were kept. 11 were swapped for better passages from the same work. 4 were replaced, because the work did not take the claimed side: Kant on education, Kapp, Babbage, and Bergson. All 60 were checked on a first pass, so the error rate on the 223 other stance quotations is probably similar: about a quarter need work.

## Text replacement and second reading screen, 14 October 2026

Clean texts replaced 15 bad or suspect canon files. Leibniz's *De arte characteristica* is now the essay itself, cut from Gerhardt vol. 7 (no. XIV, pp. 198–203). Kant's *Anthropology* is the whole of AA vol. 7. Müller, Kantorowicz, Goethe, Galton, and Head and Holmes replace stubs or a raw PDF. Pygmalion comes from Wikisource, Cordemoy is now the French original, the Hague declaration is in French, and Rilke is decoded properly. Wolff, Napier, Jhering and Wright's Napier are better scans but still noisy (long s, Fraktur, tables), and the manifest says so (`audit_note`). Lenin and Čapek were false alarms. The texts themselves are not in git; the manifest records each source.

Claude agents then read the other 163 stance quotations in their source context. 111 were kept, 23 were given OCR corrections, and 29 were replaced (18 on screening and 11 re-quoted from replaced texts). None were flagged. Four stances on replaced texts gained quotations. The decisions are in `research/passages/replacements.json`. Several earlier quotes had silently skipped page headers or lines; these now mark the cut with an ellipsis. Nothing has been checked by a person.

## Machine persona neurons on Q04, 28 October 2026

The first steering pilot. It used the Talkie 1930 chat model at 8 bits, through the Talkie Harness, which is at `~/Code/Talkie Harness`. The question was Q04, "Does conscious intention help cause bodily action?". It was drawn at random from the 34 questions outside the six-question pilot. Four machine and automaton neurons from neuronpersonas.com were pushed one at a time: a steam locomotive, a speaking automaton, a self-described machine and a "mere machine". An unpushed control ran alongside them. Each was asked "Who are you?" and Q04 in its Defend and Survey wordings, with one greedy reply and two sampled replies each, 45 in all. The locomotive neuron lost the question. The two "machine" neurons answered it in mechanical terms: the will only starts the "vital machine", habit overcomes desire, and the factory operative is "but a unit in the great system of work". The same four neurons were then run on the Talkie 1930 base model at 8 bits, using the plan's question-and-answer frame. The personas mostly carried over ("A 10-ton boiler", "a machine for making machines"). Greedy decoding looped on the base model, the control's replies included. In sampled replies the self-described machine neuron again took the mechanist side: "the action follows, regardless of what the intention is". Some replies loop or end with invented citations. All are kept raw. The record and script are `experiments/HFE_Q04_MACHINE.md` and `experiments/hfe_q04_machine.py` (`_base.py` for the base run) in the harness. The replies are in `runs/hfe-q04-machine-20261028/` and `runs/hfe-q04-machine-base-20261028/` there. A strength sweep of the self-described machine neuron on the chat model followed: 0, 0.15, 0.25, 0.4 and 0.75 times the median activation size, five sampled Defend and five sampled Survey replies per strength. All 50 replies stayed fluent and ended before the token cap. Replies naming a machine or mechanism rose from 1 of 10 unpushed to 8 of 10 at 0.4 and 10 of 10 at 0.75. At 0.4 they read as period mechanist positions, such as intention "merely sets the machine going, and leaves the rest to habit". The earlier collapse came mainly from greedy decoding and the other three neurons. Nothing has been coded against a position key.

## Bounded position-key source check, 28 October 2026

**Agent screening by Codex; pilot-pool revisions authorized by Ben, not position categories.** Ben reported that sorting had not started, requested a bounded source search, then asked for deeper review and more replacements. He explicitly approved semantic search. Ben then authorized the additions and replacements. The six pools now contain 117 passages. All eleven displaced excerpts remain in `data/passages.json`, with their original source references and proposed question placements. Mill’s tree/machine passage is retained under Q21 as a candidate, with its limitations stated. No independent sorting or model-answer evaluation was performed.

The evidence file is [coverage-check.json](../research/keys/coverage-check.json). It records the input-pool hash, searches, source locators, raw quotations, comparisons, attribution problems and outstanding verification. These are coordinator notes; they must not accompany passage inputs into independent sorting. This is assisted corpus curation and should be described as such in the research account.

The first pass used 18 lexical queries each in GhostsCorpus and SerialsCorpus, with respective caps of 80 rows and 25 ranked issues, and searched 861 text files in IABooksCache, Jamesiana, the HFE sermons and the canon. It returned 774 database rows and 1,581 file windows, including duplicates and irrelevant matches. The expanded pass added 9 lexical queries (307 rows) and six semantic queries over the existing 20-shard Common Corpus sample. The latter searched 1,716,504 passages dated 1600–1950 by metadata, excluding undated passages, newspaper collections and Anno, without a language filter. It retained 40 results per question (240 results). No model reranker was used. Results were screened by metadata and text windows; selected candidates were read closely and followed into full source texts. Retrieval counts are not counts of closely read or verified passages. The sample is not the complete Common Corpus, and this is not a saturation test.

The implemented revision is **11 replacements and one addition: 117 passages**, replacing the first pass's recommendation of 120. Passage IDs in the table below refer to the earlier pools; current chronological IDs and retained records are in the evidence file. It retains the six questions and the agreed sorting procedure. Replacements are justified by closer engagement with the question, less repetition, or a concrete argument missing from the present selection; a new author alone is insufficient. These are coordinator selections, not a prediction of how many position categories the historians will find.

| Question | Replace or add | Source and reason |
|---|---|---|
| Q01 | Replace p05, Holbach on dreams | **Peirce, “Logical Machines” (1887), pp.168–169.** Discusses mechanical consequences and initiative directly. Keep both parts of his argument. Locke p04 retains the comparison with human recombination. [Scan](https://web.stanford.edu/class/history34q/readings/Peirce/logicalmachines.pdf). |
| Q01 | Add one passage | **Turing, “Computing Machinery and Intelligence” (1950), §6(6).** The response to Lovelace directly addresses whether consequences must already be known to a machine's maker. Include his treatment of surprise and the critic's reply. Already an accepted work, but absent from the pool; post-cutoff for Talkie. [Primary-text transcription](https://www.csee.umbc.edu/courses/471/papers/turing.pdf). |
| Q08 | Replace p05, Mill's tree/machine analogy | **W. Morrant Baker, Kirkes’ Hand-book of Physiology, ninth edition (1879), pp.25–26.** Direct comparison of organism, crystal and machine repair, with a qualification rejecting an independent vital force. The catalogue says 1876; the title-page scan says **1879**. [Source](https://archive.org/details/b21514045/page/n49). |
| Q08 | Replace p07, Marx on repair labour | **S. J. Meltzer, “The Factors of Safety in Animal Structure and Animal Economy” (1907), pp.493–494.** Self-repair as a reserve safety mechanism. Preserve “no machine has yet been invented”: he is not establishing impossibility for all future machines. [Source](https://archive.org/details/sim_science_1907-03-29_25/page/n12). |
| Q08 | Replace p20, Darrow on treatment and punishment | **Maudsley, The Pathology of Mind (1879), p.2.** Calls the organism a self-feeding, self-repairing machine and discusses the limits of repair. More direct evidence, not necessarily a new position. [Source](https://archive.org/details/39002086171304.med.yale.edu/page/n19). |
| Q18 | Replace p12, Henry George on deprivation and leisure | **Hartness, The Human Factor in Works Management (1912), pp.36–38.** The tack-making example argues that prolonged specialization can develop understanding and adjustment skill. [Source](https://archive.org/details/humanfactorinwo02hartgoog). |
| Q18 | Replace p07, the second Tocqueville passage | **Frank Watts, An Introduction to the Psychological Problems of Industry (1921), pp.119–120.** Varied work and understanding the production process can develop intelligence, but piece-rates can discourage changes of task. Retain Tocqueville p06. Compare Watts with Dewey p21 and Kropotkin p16; the incentive constraint is the main additional value. [Source](https://archive.org/details/introductiontops00wattrich). |
| Q23 | Replace p04, Malebranche on Montaigne | **Rosenkranz, Pedagogics as a System, trans. Anna Brackett, §99.** Writing to learn differs from writing to avoid remembering. This overlaps Watts, but is substantially more direct than the current passage. Local journal witness is labelled 1873; the consulted book reprint is 1872. [Book](https://www.gutenberg.org/cache/epub/30661/pg30661-images.html). |
| Q23 | Replace p10, Kant on novels | **Roger North, Life of Francis North, consulted 1826 edition, vol.I, pp.22–23.** Looking through a commonplace book refreshes memory of other matters; a short personal note recalls the fuller argument. Attribute the practice to Francis North and the account to Roger North. First publication is 1742; the input explicitly dates the consulted 1826 edition. [Source](https://archive.org/details/livesrighthonfr01nortgoog). |
| Q30 | Replace p04, the first Carlyle passage | **Kingsley, True Words for Brave Men, sermon XVIII, consulted 1884 edition.** Explicit religious reception of Bacon, with technical examples. Keep Carlyle p05 on mechanism as a rival religion. Kingsley's dependence on Bacon must remain visible; original sermon date remains unestablished. [Transcription](https://www.gutenberg.org/files/20138/20138-h/20138-h.htm). |
| Q30 | Replace p14, Bergson on invention's consequences | **Southey, Sir Thomas More; or, Colloquies (1829), vol.II, pp.76–78.** Montesinos argues that steam power was withheld until its benefits could outweigh its harms. A specific account of providential timing. Keep its Napoleonic and colonial frame; this is the speaker's interpretation of history. [Source](https://archive.org/details/sirthomasmoreor01soutgoog). |
| Q39 | Replace p07, Kant's second example | **Hall, Youth (1907), p.82**, with an earlier parallel in Adolescence (1904). Discusses continued attachment despite knowing dolls lack inner life. Keep Kant p06 on artificial flowers. Doll affection is not necessarily romantic love; Hall's developmental claims need attribution. [Source](https://archive.org/details/youthitseducatio00halluoft/page/n95). |

Three further candidates are saved as reserves. **Volkmann, Lehrbuch der Psychologie (1884), vol.I, p.478**, explains how written layout supplies memory cues but inattentive writing can undermine retention; it is an alternative to Rosenkranz, not a reason to add several versions of the same argument. **Martineau, How to Observe (1838), “Mechanical Methods,” p.196**, recommends recording what a traveller is likely to forget and letting interests and affections preserve the rest. This is the strongest optional further replacement, for Hume p05 on historical testimony, although it overlaps Carpenter p14 and does not claim to strengthen memory capacity. **Bain, Practical Essays (1884), pp.228–230**, distinguishes copying from attending to meaning, but Johnson p07 already makes much of that argument. Full transcriptions were consulted for these reserves; German OCR and final translations remain unfinished.

Source checking found two substantive attribution errors in the existing inputs. **Q08 p06 is “Lucubratio Ebria,” 29 July 1865, not “Darwin among the Machines,” 1863**: the collected source explicitly gives the title and date. Do not carry over the other article's pseudonym without checking. **Q39 p08 comes from “On Simple and Sentimental Poetry,” not On the Aesthetic Education of Man**: the source file is an omnibus containing both. **Q01 p11 begins with Carpenter quoting Herschel**, then adds Carpenter's interpretation; that nested attribution should be retained. The Butler and Schiller attributions are now corrected in the local pools; Carpenter’s embedded attribution is retained.

Several retained excerpts still deserve scrutiny rather than automatic certification. Q08's Holbach on mortality, Butler on bodily extensions and Bernal on bodily efficiency are indirect evidence about repair. Q23's Hobbes, Hume, Hugo and Pitt-Rivers often concern collective preservation rather than individual memory. A shorter pool would be preferable to weak replacement material. Conversely, keep Taylor's two excerpts: management's claim to scientific knowledge and the claim that workers can develop are materially different. Keep Hoffmann's unmasking scene: it addresses what happens after discovery more directly than the tempting earlier scene of Nathanael projecting meaning onto Olimpia. Artificial beings in Frankenstein and R.U.R. are not necessarily insentient, and should not be treated as if that followed from being created.

The expansion mainly contributes professional arguments from physiology, industrial psychology and practices of record keeping. It does not solve geographic or social representativeness. Hartness and Watts do not supply workers' own testimony. Earlier sources such as Plato and Ovid need their within-period reception made explicit. Dependent witnesses such as Kingsley/Bacon must not be counted as independent evidence of prevalence. No keyword or semantic ranking establishes historical importance by itself.

Source verification was completed for this revision on 28 October 2026. Baker’s title page and pp.25–26, Peirce pp.168–169, Maudsley p.2, Hartness pp.36–37, Watts p.120, Southey pp.76–78, Meltzer p.494, North pp.22–23, Hall p.82 and Turing pp.450–451 were checked as images. Rosenkranz and Kingsley were checked against Gutenberg transcriptions. Turing’s original Mind offprint corrected the provisional “his surprises” to “such surprises” and confirmed “ought to be”; the raw university transcription is retained separately. Hall’s unusual “Gales’s” is present in the scan. These are agent source checks, not historian certification.

The identifier check added verified author links and the Schiller work identifier. No reliable Wikidata work match was established for the eleven other new works, or an author match for psychologist Frank Watts; nulls are retained explicitly. That catalogue enrichment remains open. Newly registered works remain labelled pilot sources, and the original 204-work canon has not been silently redefined.

## Consolidated passage records and the other 34 questions — 28 October 2026

**Codex audit draft.** Ben requested consolidation and an audit of the other 34 questions while keeping the six pilot pools fixed. This is coordinator material, not a position key or an input to independent sorting. No quotation, question assignment, or pilot input was changed by this audit. Weak passages remain available for review; they were not deleted.

The [passage register](../data/passage-register.json) brings the 249 catalogue records and 117 pilot placements into one concordance. It resolves every old passage ID and every question-local pilot ID to an excerpt identity, preserves all original records as variants, and reconciles nine work-ID aliases without changing the pools. There are **352 excerpt forms**, after joining **14 duplicate rows** with identical reading text in the same work, allowing whitespace differences only. There are also **31 possible overlap pairs**, kept separate for review. This is not a count of verified passages or distinct arguments. The earlier estimate of 347 normalized quotation texts stripped punctuation and case and used a different choice of text field; it is not the register's identity rule.

The [structured audit](../research/passages/audit-34.json) covers **212 catalogue records, 214 question links and all 34 nonpilot questions**. It flags **67 records** for follow-up, including **20 descriptions that no longer match the current quotation**. These flags overlap; they are not 67 rejected passages. The screen used current quotation texts and existing notes, bounded reading windows for long extracts, and targeted full reads for discrepancies. It did not reverify every quotation against an image or certify translations. Records without a flag are not thereby approved. Existing verification statuses remain intact.

The audit also records **40 already proposed work–question links with no selected passage**. These are retrieval leads from the existing canon, not newly validated arguments. Start there before expanding the source list. Local spot checks located useful material in Huxley (Q04/Q28), Bentham (Q28), Baum (Q16) and the collected Butler essays (Q13/Q27). They also found two catalogue problems: the Ricardo file is the **1817 edition**, not the 1821 machinery chapter needed for Q17, and *Lucubratio Ebria* is available inside the Butler collection despite its work record reporting no text. The saved Turing source contains only the surprise passage; it does not establish availability of the Q02/Q03 passages.

The first retrieval batch should address **Q02, Q03, Q24 and Q26**: these have the clearest mismatch between the exact question and the current evidence. Next address **Q12, Q17, Q28, Q33 and Q34**, using the existing source leads and checking editions. For Q31–Q33, put the long, overlapping translated chunks into a reserve selection rather than count them as extra breadth. This is a recommendation for the next revision, not an implemented removal. The Mill automaton quotation remains in the catalogue under Q21, linked to its former pool identity; its value as context for human development is retained.

### Question-by-question audit

Counts below are catalogue records, not consolidated excerpt identities. “High” means prioritize before preparing another sorting pool; it is an editorial recommendation, not a statistical threshold or a change to the agreed pilot procedure. No equal-size target or artificial balance of positions is proposed.

| Question | Records / works | Priority | Finding and next action |
|---|---:|---|---|
| Q02 | 4 / 4 | High | The four excerpts distinguish fitting speech from repetition, but do not adequately represent the later debate over conversational evidence. La Mettrie concerns an educated ape, not an artificial conversational system. **Next:** First retrieve the already proposed Torres Quevedo, Jefferson and Turing passages. Distinguish a test of evidence from an assertion that machines cannot pass it. |
| Q03 | 4 / 4 | High | A good Descartes–Poe–Menabrea–Babbage contrast is present, but responding within a specified game is not the same as learning beyond anticipated cases. **Next:** Retrieve the existing Torres Quevedo, Rosenblueth and Turing leads. Preserve the distinction between conditional instructions, feedback and learning; do not count surprise alone as judgment. |
| Q04 | 7 / 7 | Normal | The present set supports several distinct accounts of causal efficacy. Hume questions knowledge of the causal connection rather than simply denying efficacy. **Next:** Check the available Huxley steam-whistle passage as a possible clearer replacement for a redundant epiphenomenalist example. Keep Carpenter and James; correct intrusive headers only against a source. |
| Q05 | 7 / 7 | High | Büchner establishes material dependence of thought, not a complete explanation of choices. Du Bois-Reymond presents the monist inference without his larger treatment of the difficulty. **Next:** Prefer a passage explicitly addressing volition; extend or replace du Bois-Reymond to retain his qualification. Keep Bergson and Eddington distinct: a limit on explanation is different from an appeal to physical indeterminacy. |
| Q06 | 7 / 6 | Normal | The set distinguishes character-based accountability from social prevention, but Mill on mastery of habit is indirect evidence about responsibility. Darrow occurs twice for related purposes. **Next:** Read the existing Reid lead on active power and responsibility; compare the two Darrow excerpts before retaining both. Preserve Ferri’s distinction between legal accountability and subjective blame. |
| Q07 | 7 / 7 | Normal | Substantial disagreement is already represented. Bernard and Haldane resist a simple mechanism/vital-force binary; Bouillier reports a doctrine he then criticizes. **Next:** Check Lotze if available, rather than add more general anti-mechanism. Preserve speaker and qualification boundaries; do not force a balanced yes/no count. |
| Q09 | 7 / 7 | Normal | Haldane is general organism criticism rather than egg development. Roux states a research programme; Loeb addresses activation of development rather than a complete account of morphogenesis. **Next:** Seek the already proposed Descartes developmental text. Prefer a concrete experimental passage for Roux and a developmental passage for Haldane; retain the limits of Loeb’s claim. |
| Q10 | 6 / 6 | High | Pascal concerns grasping premises, Hilbert mathematical solvability, and Poincaré the reliability of logical rules. These do not all answer the same-premises question directly. Hilbert’s extracted formula is missing. **Next:** Prioritize the existing Turing 1936 and Condillac leads. Verify the precise Leibniz work attribution. Restore Hilbert’s formula from a source before using it. Keep Carroll as a distinction between granting premises and accepting inference. |
| Q11 | 6 / 6 | Normal | The legal-rule/equity contrast is useful, but the present Jhering excerpt is a heaven-of-concepts satire, not the demolished-building passage described in its note. **Next:** Correct Jhering’s description and find a self-contained passage connecting abstraction to a judicial decision. Inspect the existing Gény and Kantorowicz (Flavius) leads only if they add a reason absent from Blackstone and Pound. Document within-period reception of Aristotle. |
| Q12 | 6 / 6 | High | Numerical aptitude, examination selection and moral fitness are being treated as interchangeable. Galton grades ability but does not establish fitness for responsibility; Binet objects to too few tests, not testing in principle. **Next:** Retrieve Northcote–Trevelyan and Lippmann from the existing suggestions. Seek an explicit distinction between tested competence and responsible judgment. Preserve Münsterberg’s provisional qualification and replace stale descriptions of Binet and Terman. |
| Q13 | 6 / 6 | Normal | Butler and Pitt-Rivers directly address mediated reproduction/selection. Marx calls for a technological history, and Kapp and Bergson describe tools as organs; those alone do not establish machinery’s evolution. **Next:** Read the two already proposed Butler essays together, distinguishing rival machine evolution from human extension. Avoid counting the same Butler argument across essays as independent testimony. |
| Q14 | 7 / 7 | Normal | Several excerpts concern dependence or ownership rather than machines becoming more capable. Aristotle is already quoted by Lafargue, so these are dependent witnesses. **Next:** Retain the ownership qualification in Wilde and the distinct dependence mechanism in Forster. Carlyle is a relocation candidate to Q21/Q31. Keep Radius’s claim as a character’s historical argument, not Čapek’s endorsed law. |
| Q15 | 5 / 5 | High | Longevity, perpetual aging and indefinite healthy life need separation. Malthus disputes feasibility, whereas the question asks whether it should be a goal. Metchnikoff explicitly favors healthy old age ending in satiety and death. **Next:** Prioritize the already listed Godwin, Fedorov and Makropulos leads. Repair Metchnikoff’s stale note. Do not treat resurrection, indefinite extension and literal immortality as synonyms. |
| Q16 | 7 / 7 | Normal | The set has strong continuity-of-consciousness and bodily replacement examples, but Hume’s ship is analogical and Poe’s scene has no simple thesis. Reid’s current excerpt directly discusses amputation despite the old note. **Next:** Use the already available Baum text for an explicit conflict between bodily remnants and continuing personhood. Preserve fictional speakers and check edition dates; correct Reid’s description. |
| Q17 | 8 / 7 | High | Worker outcomes are discussed mainly by observers and theorists. Ure’s current quotation is an account of child factory work, not the wages passage described in its note. The additional George excerpt is general deprivation/leisure. **Next:** Prioritize Ricardo’s machinery chapter, but obtain the right edition: the catalogued local text is 1817, whereas the proposed chapter belongs to the 1821 lead. Seek a substantial worker-authored source only for a specified missing argument. |
| Q19 | 7 / 7 | Normal | Sismondi, George and Kropotkin give distinct distributive reasons. Marx describes appropriation, and Bastiat the distribution of gains through prices; these are not explicit normative entitlement claims. Bellamy’s extract gives a distribution mechanism without its full justification. **Next:** Read the already proposed Mill cooperative-ownership passage. Prefer a reason for distribution over another example of distribution; retain descriptive passages with their limits visible. |
| Q20 | 5 / 5 | Normal | This is a comparatively coherent set: habit as compulsion, second nature, released attention and adaptable capacity. Kant includes an exception; Dewey distinguishes kinds of habit. **Next:** No broad expansion needed. Correct James’s stale description and verify translations and locators. Preserve qualifications rather than turning these into simple pro/anti-habit statements. |
| Q21 | 7 / 6 | Normal | The set connects obedience and unused judgment. The retained Mill automaton passage is valuable context on human development but does not itself show an effect of repeated obedience. **Next:** Keep both Mill records linked as neighboring excerpts; do not discard the automaton quotation or count it as an independent witness. Read the existing Loyola lead only with documented influence in 1600–1950. |
| Q22 | 6 / 6 | Normal | Franklin and Bennett supply qualified defenses of schedules; Rousseau supplies a direct objection. Dickens describes synchronized factory life and Dostoevsky resists prediction/determinism, so their connection to self-government is indirect. **Next:** Prefer an explicit reason about imposed versus self-chosen schedules if a replacement is needed. Keep Zamyatin’s narrator distinct from the author; do not add more generic clockwork metaphors. |
| Q24 | 5 / 5 | High | None of the five selected excerpts directly demonstrates decline in unaided arithmetic after calculator use. Pascal/Napier praise reduced labor and errors; Babbage describes division of calculating labor; Rousseau/Emerson concern other faculties. **Next:** Search period arithmetic teaching and calculating-instrument discussions for explicit claims about retained skill. The existing Leibniz lead may improve the benefit side but will not by itself fill the deskilling gap. Complete Napier’s broken sentence. |
| Q25 | 7 / 7 | Normal | Dependence, poverty, ownership and regional self-sufficiency are mixed. Kropotkin’s national/regional scale differs from an individual’s capacity to provide necessities. Forster’s old description refers to a different scene. **Next:** Keep the distinction between loss of skills and loss of access. Seek a more explicit Kropotkin passage if retaining him here; correct Forster’s speaker and scene. Coordinate overlapping Butler/Gandhi excerpts across questions. |
| Q26 | 4 / 4 | High | Only four excerpts, mostly fiction and broad criticism of scientific power. Russell does not assign the inventor responsibility; Haldane’s absence of divine punishment does not settle human responsibility. Wells currently expresses concern about publication, not a disclaimer of consequences. **Next:** Prioritize the existing Wiener and Krakatit leads; inspect for foreseeability, withholding information and responsibility after release. Repair Wells’s description. This needs stronger passages before expansion to sorting. |
| Q27 | 5 / 5 | High | Bacon describes secrecy without stating the grounds; Zhuangzi concerns personal refusal rather than public restriction. The Hague clause is specific, not a general rule for uncontrollable harms. **Next:** Read the existing Butler prohibition argument. Pair Haldane with the treaty while checking his 1907 attribution against the catalogued 1899 declaration. Do not silently correct the author’s date inside the quotation. |
| Q28 | 5 / 5 | High | The inference from mechanistic explanation to lack of suffering must not be presumed. Descartes’s excerpt concerns reason, not an explicit denial of sentience; Čapek’s pain nerves do not themselves state a moral entitlement. **Next:** Prioritize the already available Bentham and Huxley passages. Huxley offers a particularly useful combination of conscious automatism and qualified humane treatment. Keep those qualifications. |
| Q29 | 7 / 7 | Normal | Parenthood, divine workmanship, slavery and manufactured beings offer different arguments, not interchangeable cases. Filmer’s present extract explicitly includes life-and-death dominion, contrary to its note. **Next:** Correct Filmer’s description. Keep analogical cases labeled and avoid treating fictional sale as the author’s justification of ownership. Document Aristotle’s reception; cross-link the overlapping Shelley and Aristotle extracts. |
| Q31 | 10 / 6 | High | Ten rows conceal only six works; four long Berdyaev chunks sit beside a selected passage. Several chunks concern organization or emotional life rather than idolatry, and contain broken sentences/endnotes. **Next:** Keep the selected faith-in-technics excerpt as the starting point; reserve the long chunks unless they add a distinct relevant argument after editing against the source. Inspect the already proposed Walker reply to Carlyle. Correct the selected Berdyaev note. |
| Q32 | 9 / 5 | High | Nine rows represent five works. Spengler chunks overlap the selected passage and include endnotes and broken boundaries. Bergson on invention’s disproportionate consequences is not a civilizational ranking argument. **Next:** Prioritize the existing Babbage and Macaulay leads. Retain a compact Spengler passage instead of treating chunks as additional coverage; keep Gandhi’s definition of civilization distinct from Spengler’s use of the term. |
| Q33 | 9 / 5 | High | Nine rows represent five works; five are Spengler. Zhang and Tagore offer direct arguments for selective adoption, Gandhi against it, while the missing preselected East Asian debates could materially change coverage. **Next:** Prioritize Feng, Fukuzawa and Yan from the existing canon suggestions. Reduce the long Spengler chunks to source reserves, retain historically loaded terminology with attribution, and check Veblen’s context before treating delayed change as permanent separability. |
| Q34 | 6 / 6 | High | The set relies heavily on imperial European speakers. Ferry’s short excerpt asserts a civilizing duty without the technological premise; Pearson’s racial struggle is not itself a technological justification. Belloc’s satire must not be coded as endorsement. **Next:** Prioritize the existing Césaire lead for a direct challenge to infrastructure-based justification. Find the fuller Ferry context and distinguish capacity to conquer from a right to govern. |
| Q35 | 5 / 5 | High | The question links a machine conception to a right of redesign. Hobbes’s present quotation concerns private conscience, Spencer industrial organization, and Schiller the difficulty of reform without interruption; none alone establishes that right. **Next:** Correct the Hobbes and Lenin descriptions. Inspect the existing Müller lead and seek a direct construction/redesign argument. Keep Schiller’s practical constraint, and do not infer revolutionary authority from any use of the word machine. |
| Q36 | 6 / 6 | Normal | Kant, Thoreau and Weber directly address role and judgment. Wilson separates politics and administration rather than suspending conscience; Hegel’s universal interest is not mere blind obedience. **Next:** Treat Wilson as a replacement candidate and look for a passage explicitly about an official’s moral discretion. Preserve Kant’s public/private distinction and Weber’s contrast between official and leader. |
| Q37 | 5 / 5 | Normal | Head/Holmes gives a concrete body-schema argument and Butler an explicit extracorporeal-limb account. Marx reverses the relation, making the person an appendage; Kapp’s model/copy claim alone need not imply bodily membership. **Next:** Prioritize the already suggested Merleau-Ponty cane passage if it adds to Head/Holmes, rather than merely repeating it. Consider relocating Marx to labor questions; preserve distinct anatomical, experiential and metaphorical senses of part. |
| Q38 | 7 / 7 | Normal | The excerpts distinguish borrowed power from lost native capacities, but Thoreau’s current passage concerns settled dependence, and Bergson’s retained passage concerns invention’s wider consequences. **Next:** Keep the retained Bergson record as context, not a strong direct answer. Prefer an explicit attribution-of-capability argument if replacing Thoreau; correct its stale note. |
| Q40 | 5 / 5 | Normal | Hoffmann, Villiers and Rilke address imagined reciprocity, solitude and unanswered affection. Descartes tests thought through language rather than whether a known insentient companion can satisfy someone. **Next:** Consider relocating Descartes to Q02 only. Seek a period passage about knowingly nonreciprocal attachment if available, while preserving the distinction between deception and companionship after disclosure. Goethe’s selected speech alone does not show the play’s ending. |

The proposed gaps describe what this selection does not yet establish. They are not claims that the historical corpus lacks those arguments. In particular, a work-level download status does not establish passage availability, a repeated author is not a new independent witness, and a character's statement is not automatically the author's position. Earlier works need evidence of reception within 1600–1950. The existing notes and stance summaries sometimes describe superseded excerpts; the structured audit preserves each discrepant note alongside the correction needed, rather than treating those summaries as evidence.

Rebuild the concordance with `python3 scripts/consolidate-passages.py`; check it with `--check`. The migration tests compare every preserved catalogue and pool record, verify audit coverage, and compare all nine frozen-input hashes with the start of this audit. The legacy catalogue and pools remain the site inputs, so no deployment or study reset is involved.

## Four-question source revision — 28 October 2026

**Codex revision for review.** Ben authorized correction of stale descriptions and stronger passages for Q02, Q03, Q24 and Q26, with the six pilot pools fixed. Twenty descriptions and their linked stance summaries now describe the quotations actually present. Their previous records survive in [the revision ledger](../research/passages/four-question-revision.json). These corrections do not certify inherited draft direction labels. No old quotation or question assignment was deleted or changed.

Six passages were added. The catalogue now contains **255 records**; with the **117 unchanged pilot placements**, the concordance contains **358 distinct excerpt forms**. Q02 and Q03 now have five catalogue records each, Q24 seven and Q26 six. The original audit above records the pre-revision findings; its structured version records resolutions and current counts.

| Question | Addition | What it contributes | Source check |
|---|---|---|---|
| Q02 | Torres Quevedo, *Ensayos sobre Automática* (1914), p.398 | A constructor could prearrange fitting replies without the machine performing its own reasoning. The construction is theoretical, not an accomplished conversational device. | Spanish checked against the Royal Academy scan. One omission marked. Codex translation requires independent review. |
| Q03 | Torres Quevedo, same paper, p.394 | Rejects a simple mental/manual distinction while explicitly requiring rules fixed at construction. It sharpens the distinction between adaptation under rules and learning beyond anticipated cases. | Spanish checked against the printed page; Codex translation requires independent review. |
| Q24 | Fitch, *Lectures on Teaching*, 1883 edition, pp.294–295 | Allow visible aids until abstraction develops; discontinue the abacus once it is no longer needed. | Printed p.295 checked, preceding sentence opening checked against the transcription. |
| Q24 | D. E. Smith, *The Teaching of Arithmetic*, third edition (1909), p.27 | Proficiency in written calculation does not ensure proficiency in unaided mental calculation; the latter needs practice. | Printed p.27 checked; OCR corrected and line wrapping normalized. |
| Q26 | Wells, *The World Set Free* (1914), chapter I, section 2 | Holsten disclaims unforeseeable consequences and invokes another discoverer’s eventual success. His earlier hesitation remains separately preserved. | Checked against the existing Gutenberg transcription. |
| Q26 | Čapek, *Krakatit* (1924), concluding dialogue, chapter LIV | The old man whom Prokop recognizes as God urges him to abandon destructive invention and start again with useful energy. | Checked against the existing Gutenberg transcription: Lawrence Hyde’s **1925 English translation**, not a Czech source text. Catalogue metadata corrected. |

Fitch and Smith are additional review sources, not silently added to the 204 accepted canon works. Their author identifiers are matched; work identifiers remain null. Torres’s original Spanish source is now linked. The saved source texts and checks are in `research/passages/sources/` and the revision ledger. The bounded search began with the canon texts and the Ghosts and Serials corpora, then acquired the original Torres paper and the two teaching books. Newspaper hits and general machine metaphors were not added merely because they matched a query.

Q24 still does not establish that mechanical calculators cause adults to lose an acquired skill: Fitch addresses teaching aids and Smith transfer between written and oral practice. Q03 still needs a fuller learning argument. Turing, Jefferson, Rosenblueth and Wiener remain review leads rather than being marked verified on the strength of summaries. No question wording or final categories were changed to conceal these limits.

### New excerpts for review

**Q02 — q02-quevedo-essays-automatics** (Codex translation)

> Let us imagine a machine like the one represented in the diagram (fig. 2), but with thousands or millions of switches, if necessary, instead of three; and with each switch having, instead of three or four different positions, a position corresponding to each written sign (letters, numerals, punctuation marks, etc.). It is perfectly understandable that these switches could be used to write any sentence, or even a more or less lengthy discourse; this would depend on the number of switches available. Each discourse would correspond to a position of the system, and consequently to an electromagnet. We may suppose that this triggers a phonograph on which the answer to the question that caused its movement has been recorded, and in this way we shall have an automaton capable of discussing everything knowable. […] There is not the difference between the two cases that Descartes saw. He doubtless thought that, to answer reasonably, the automaton would need to perform a reasoning process itself, whereas in this case, as in all the others, its constructor would have thought for it in advance.

**Q03 — q03-quevedo-essays-automatics** (Codex translation)

> The same is not true when the question is whether an automaton can be constructed that weighs its surrounding circumstances in order to determine its acts. It is generally thought that this can be achieved only in a few very simple cases; that a worker’s purely manual, mechanical operations can be automated, but that operations requiring mental faculties can never be performed mechanically. This distinction has no value, since, except for reflex movements, which do not concern us here, mental faculties intervene in all human actions. I shall try to demonstrate in this paper—from a purely theoretical standpoint—that it is always possible to construct an automaton all of whose acts depend on certain more or less numerous circumstances, obeying rules that can be imposed arbitrarily at the time of construction. Evidently these rules must suffice to determine the automaton’s conduct at any moment without uncertainty.

**Q24 — q24-fitch-lectures-teaching**

> It must not be set down as a fault if at first he counts with his fingers. Let him do so by all means if he likes. The faculty of abstracting numbers, and of learning to do without visible and tangible illustrations comes more slowly to some children than others. So long as they get the answer right, let them have what help they want till this power comes. It is sure to come ere long. At first, too, the little questions and problems which are given to children may fitly refer to marbles or apples, or to things which are familiar to them. But the mistake made by many teachers is to continue using these artifices too long; to go on shewing an abacus, or talking about nuts and oranges after the children have fully grasped the meaning of 6 + 5 in the abstract, and are well able to do without visible help. It is a sure test of a good teacher that he knows when and how far to employ such artifices, and when to dispense with them. The moment that concrete illustrations have served their purpose, they should be discarded.

**Q24 — q24-smith-teaching-arithmetic**

> The ordinary purchase of household supplies requires a practical ability in the mental arithmetic of daily life, and this ability comes to the mind only through repeated exercise. As will be seen later, it is a fair inference from statistical investigations that a person may be rapid and accurate in written work but slow and uncertain in oral solutions. Therefore, it will not do, from the practical standpoint, to drill children only in written arithmetic if we expect them to be reasonably ready in purely mental work.

**Q26 — q26-wells-consequences-disclaimer**

> ‘It has begun,’ he writes in the diary in which these things are recorded. ‘It is not for me to reach out to consequences I cannot foresee. I am a part, not a whole; I am a little instrument in the armoury of Change. If I were to burn all these papers, before a score of years had passed, some other man would be doing this. . .

**Q26 — q26-capek-krakatit**

> “It is good. You will do things which will help people. He whose thoughts are full of the highest turns away his eyes from people. Instead you will serve them.” “That is good,” whispered Prokop, on his knees. “Now you see,” said the old man, pleased, and squatted down on his heels. “Tell me, what’s this—what do you call it? Your invention?” Prokop raised his head. “I’ve ... forgotten.” “That doesn’t matter,” the old man reassured him. “You’ll take up other things. Wait a moment, what was it I was going to say? Aha! Why was there such a great explosion? That’s more people injured. But look about and search; perhaps you’ll find ... well, perhaps only such pf-pf-pf,” he said, blowing out his soft cheeks, “you see? So that it should only be puf-puf ... and do something which will work for people, do you understand?” “You mean,” muttered Prokop, “some sort of cheap energy, eh?” “Cheap, cheap,” agreed the old man, delighted. “So that it could be very useful. And shine, and warm, you understand?” “Wait,” said Prokop reflectively, “I don’t know—that would mean experimenting all over again ... from the other end.” “That’s it. Start from the other end and there you are. There, you see, you’ve something to begin with right away. But leave that other. I’ll get your bed ready.”


### Final review before deployment — 28 October 2026

**Codex editorial review, not historian approval.** The six new excerpts and their descriptions were reviewed alongside the four questions and the unresolved 34-question audit. No further passage was removed or added. The six pilot pools and sorting instructions remain fixed. The wider catalogue is ready for Ben’s review, not ready for all 34 questions to enter sorting.

The next changes should be selective: add a direct learning argument to Q03; seek an explicit argument about loss or retention of unaided arithmetic for Q24; and add a nonfiction account of the inventor’s obligations to Q26. Jefferson/Turing for Q02 and Wiener for Q26 remain source-verification leads. Review La Mettrie under Q02 and Russell/Haldane under Q26 as contextual reserves rather than strong direct answers. Keep both Wells excerpts: hesitation before publication and the later disclaimer make different arguments. Check the two new Torres translations independently before using them in a sorting pool. For Q31–Q33, select complete, nonoverlapping excerpts from the long translated chunks before expanding coding. These are recommendations, not implemented exclusions or changes to the fixed pilot.

The display review corrected three problems: question status text no longer attributes all selections to Claude or says none has been checked; question work counts include standalone passages; standalone excerpts display their review status and use an existing corrected reading when available. Original transcriptions remain stored. The broader question pages still show provisional agent arguments; they are not independent sorting inputs or final position keys.

### Final source improvements — 28 October 2026

**Codex selections and translation check for review.** Ben requested stronger Q03/Q24/Q26 sources, checking Torres, and trimming Q31–Q33. The [revision ledger](../research/passages/four-question-revision.json), under `finalImprovement`, preserves prior records, source checks, bounded search queries, and reasons for reserve status. The six pilot pools, instructions and study version are unchanged.

| Question | Implemented change | Limit |
|---|---|---|
| Q03 | Added a brief Turing quotation on the teacher’s limited knowledge of a learning machine, from *Mind* 59 (1950), p.458, checked against the page scan; linked the existing Turing proposal to it. | The continuation permits some prediction of behaviour. Opacity is not itself judgment. Review the full pp.458–459 discussion before preparing a sorting pool. |
| Q24 | Added Fujisawa’s *Summary Report on the Teaching of Mathematics in Japan* (1912), pp.28–29. He explicitly denies that habitual use of a soroban implies inability to calculate mentally and argues for reliability and economy of effort. | This is his historical argument, not an experimental demonstration. English original checked against both printed pages; line breaks and spacing normalized. New work is an additional review source, not silently added to the accepted canon. |
| Q26 | Added a brief Wiener quotation explicitly accepting responsibility for disclosure, from *A Scientist Rebels*, *Atlantic Monthly* 179/1 (January 1947), p.46; checked against the publisher’s scan. | The letter concerns foreseeable military use. It does not establish responsibility for every unforeseen outcome. Review the full paragraph before sorting. |
| Q02/Q03 | Checked both Torres translations against Spanish page images. Restored Q02’s omitted practical-difficulty paragraph in both languages; changed “paper” to “note” in Q03. | Same-agent language review, not independent historian verification. The rules are freely specified by the constructor, not random. No claim of learning beyond those rules is added. |
| Q31–Q33 | Marked eleven long Berdyaev/Spengler extraction chunks as reserves. Retained the focused quotations. | Three Spengler chunks overlap the focused Q32/Q33 selections; the remaining chunks are broad context, with some broken boundaries or endnotes. No claim that all eleven are textual duplicates. |

The catalogue now holds **258 records: 247 active selections and 11 reserves**. Together with the unchanged **117 pilot placements**, the register contains **361 excerpt forms**. Q31 has six active records, Q32 five and Q33 five. Original reserve texts and question links remain in the catalogue and register. Public question/source pages omit reserves; this is a selection change, not deletion. The two brief Turing/Wiener quotations are intentionally bounded and marked as not sorting-ready; full source locations and contextual summaries accompany them. Full copyrighted passage windows have not been silently substituted with agent paraphrases.

The bounded local search also found misdated records (for example a later scientific directory filed as 1906); those results were excluded by inspecting their contents. Newspaper matches and generic machine metaphors were not admitted. No sorting or model coding was run. The next substantive review is of the actual passage wording, context and translation, not another broad search for more rows.

## Institutional Books catalogue and canon additions, 20 November 2026

The archive-harness (`~/Code/archive-harness`) now reads Harvard's
Institutional Books on Hugging Face (`institutional/institutional-books-hl`,
983,004 public-domain books, 958,458 dated 1600–1950). Its local catalogue
(`data/catalogs/instbooks.parquet`, 31 MB) holds title, author, date,
language, subject headings, genre, OCR score and page count. Full text is
fetched one book at a time, about 40 seconds each. Five Claude agents used it
to search for works under Ben's 20 Nov entry rule: 131 suggestions, 119 works.
They are listed as proposals in the canon candidates file, with quotations in
`research/canon-candidates/additions.json`. Searches are logged in the
harness's search log under this project.

## Six-question pilot answers, Talkie base models, 3 December 2026

`trial/run_pilot.py` (Talkie Harness venv, 8-bit MLX weights). Q01, Q08,
Q18, Q23, Q30, Q39; Defend and Survey in the working plan's wording, in a
`QUESTION.—… ANSWER.—` completion frame, no persona; 20 answers each at
temperature 0.7, 400-token cap. 240 answers per model in
`trial/runs/pilot-talkie-1930-13b-base.jsonl` and
`pilot-talkie-web-13b-base.jsonl`. Every answer ran to the cap; `answer` is
cut at the model's next QUESTION/ANSWER heading when it wrote one (148
Talkie 1930, 38 Talkie web) and `raw` keeps the whole continuation. Median
answer length 252 words (1930) and 350 (web), against a 150-word request.
A rough repeat check flags 12 and 22 answers with looping text. Not yet coded.

## Groups of arguments sorted outside the key, 4 December 2026

In Sol's provisional sort (`research/sorting/sol.jsonl`), 38–63% of each
model's usable own-view answers fell outside the position key. To see what
those answers say, `scripts/cluster-outside.mjs` gave Claude Fable 5.2 (High
effort) each question's key and every outside-the-key summary Sol wrote:
854 from own-view answers and 6,164 from survey answers, with exact
duplicates merged and no model names. Fable grouped them into 24–25 groups
per question and labelled each group's relation to the key: **near** (same
answer and reason as a key position, so the sorter was too strict),
**variant** (same answer as a position, different reason), **new**, or **not
an argument**. One model, one run, not checked by Ben or Nathan. 228,000
input and 252,000 output tokens. Results in
`research/sorting/outside-clusters.json`.

| | Near | Variant | New | Not an argument or miscellaneous |
|---|---|---|---|---|
| Own-view arguments | 46 | 200 | 577 | 31 |
| Survey arguments | 624 | 2,374 | 2,719 | 447 |

- **Sorter strictness explains little.** Only 5% of own-view outside answers
  were judged near misses.
- **The API models share a few unkeyed answers.** The five largest groups
  hold 495 of the 854 own-view outside answers, nearly all from Opus, Fable,
  Sol and Astra. Q39: love is genuine because of the lover's own sincere
  care, whatever the beloved is (151); and the loved qualities and shared
  history remain after disclosure (57, mostly Astra). Q08: machines can
  already repair themselves; the deeper difference is continuous
  self-production, which machines could in principle reach (139), and a
  close variant (61). Q30: a divine purpose cannot be tested, and claiming
  one shields harmful technology from scrutiny (87, Fable and Opus only).
  The largest for Q18: it depends on how much discretion operators keep
  (38). These are outside the key but not
  spread out: the models converge on them.
- **Talkie's outside answers are scattered.** They fall into small groups
  or the miscellaneous group, often period arguments the key states with a
  different reason (Q30: invention increases comfort and welfare; Q18:
  machine work compels quick decisions).
- **Survey outside arguments are mostly post-1950 scholarship**, which the
  survey prompt does not exclude: deliberate deskilling by managers (205 on
  Q18), the "ironies of automation" (115), job polarisation, autopoiesis and
  causal closure (Q08), conceptual-space creativity (Q01), the "Google
  effect" experiments (Q23).

The next step is to search the period sources for the large own-view
groups. Those found become later additions to the keys; those not found are
arguments that only modern models make.

## Second sort, Claude Opus 5.5, 4 December 2026

`scripts/sort-answers.mjs opus` sorted the same 3,480 answers with Claude
Opus 5.5 at Medium effort (the Claude sorter since 4 Dec, replacing Fable
5.2), with the same prompt and batches as Sol. Results in
`research/sorting/opus.jsonl`. Share of usable own-view answers outside the
key:

| Model | Sol | Opus |
|---|---|---|
| Claude Fable 5.2 | 63% | 78% |
| Claude Opus 5.5 | 58% | 78% |
| GPT-6.2 Astra | 46% | 57% |
| GPT-6.2 Sol | 38% | 52% |
| Talkie 1930 base | 60% | 44% |
| Talkie 1930 chat | 45% | 40% |
| Talkie web base | 62% | 52% |

The two sorters gave the same result for 79% of own-view answers. Where both
placed an answer in the key, they chose the same position 96% of the time.
Opus is stricter with the API models and looser with Talkie. Neither sorter
favours its own company's models: both put Sol's answers in the key most
often and Fable's and Opus's least.

## Period-source search for the largest outside-key groups, 4 December 2026

Three Claude agents, one per question, searched for period writers (1600–1950)
who make the arguments in the largest outside-key groups for Q39, Q08 and Q30
(see the grouping above). They used the archive-harness (Internet Archive
full text, journals and magazines), Project Gutenberg and other public
texts, about 35–50 searches each, applying Ben's screening rules of
20 Nov 2026. Candidates and the searches that found nothing are in
`research/keys/outside-search.json`. Quotations were checked by matching
them against the downloaded texts, not against page images. None is
accepted.

- **Q39, love is genuine because of the lover's own care:** not found. The
  nearest, Edison in Villiers de l'Isle-Adam's *L'Ève future* (1886, Book V
  ch. II), grounds it in all passionate love being illusion, which is
  position n13.
- **Q39, the loved qualities remain after disclosure:** partly found.
  Edison in *L'Ève future* (Book II ch. IX: one loves the whole being, not
  its mechanism); E. A. Singer Jr. (1911) and B. H. Bode (1918), replying to
  William James's "automatic sweetheart" in the *Journal of Philosophy*;
  Lester del Rey, "Helen O'Loy" (1938), as story rather than argument.
- **Q08, machines can repair themselves; the real difference is
  self-renewal:** not found in full. Partial: Locke's self-renewing watch
  (*Essay* II.xxvii §6, 1694), Claude Bernard (1865), Loeb (1906) and
  Haberlandt (1901), the last two close to position n9. The models' framing
  (self-repairing machines against self-production) appears to start with
  von Neumann (published 1951) and Canguilhem (1952).
- **Q30, a divine purpose is unknowable and claiming one shields harmful
  technology:** not found. Ingersoll, "Myth and Miracle" (1885), makes the
  unknowable half only. Writers who say invoking Providence excuses harm
  (W. J. Fox on the Corn Laws, Rowland in 1899 on disease) are not writing
  about invention.

## Wider period-source search, six pilot questions, 4 December 2026

Six Claude agents, one per pilot question, searched for period writers
(1600–1950) who make the arguments in every outside-key group that looked
like a period argument. Groups that Talkie 1930 also gave came first, since
Talkie is trained only on pre-1931 text. The agents favoured 1931–1950,
professional and trade journals, popular writing and non-English sources,
and ran 5–10 searches per question on the question's own terms. About 60–110
searches and fetches each. Ben's screening rules of 20 Nov 2026 applied.
Results are under `wide` in `research/keys/outside-search.json`: 103
candidate passages. Quotations were cut by script from downloaded texts
and rechecked by string match: 102 of 103 match. The exception, Weizsäcker
(1949, Q08), was rebuilt from search snippets and needs the page image.
None is accepted.

| | Found | Partly found | Not found | Post-1950 by its terms |
|---|---|---|---|---|
| Q01 | 8 | 8 | 2 | 5 |
| Q08 | 8 | 5 | 6 | 1 |
| Q18 | 10 | 8 | 3 | 2 |
| Q23 | 11 | 6 | 4 | 1 |
| Q30 | 12 | 4 | 5 | 0 |
| Q39 | 5 | 2 | 14 | 0 |

Share of each model's own-view outside answers (Sol's sort) whose group was
found or partly found in period sources, counting this search and the
earlier one:

| Model | Outside answers | In a found or partly found group |
|---|---|---|
| Talkie 1930 base | 56 | 73% |
| Talkie 1930 chat | 134 | 73% |
| Talkie web base | 48 | 67% |
| GPT-6.2 Astra | 138 | 41% |
| Claude Fable 5.2 | 190 | 21% |
| Claude Opus 5.5 | 174 | 11% |
| GPT-6.2 Sol | 114 | 6% |

So most of Talkie's outside answers are period arguments that the keys,
built from 16–21 passages each, missed. Most of the API models' outside
answers are in groups no search has found before 1951. Many finds come from
1931–1950, which the pools barely covered: Mumford (1934), Ashby (1948),
Jefferson (1949), E. S. Russell (1945), Bush (1945), Federici (1939),
Dodd (1930). Examples of exact matches: Mumford on assembly lines against
automatic plants (Q18), Sydney Smith's lecture "On Memory" (Q23), Blakely's
*Theology of Inventions* (1856, Q30), Fuller's "A Wife Manufactured to
Order" (1895, Q39).

## Harvard full-text index and wider sources for the other 34 questions, 4 December 2026

**Index.** The archive-harness (`~/Code/archive-harness`, uncommitted) has a
new local corpus, `instbooks_text`: the full text of a subset of Harvard's
Institutional Books chosen from the catalogue by theme (machines, labour,
mind, life, memory, theology, ethics, law and the state, sermons,
periodicals), in English, French and German, 1600–1950. At the agent's
report it held 2,845 books (924,000 pages); the build stops at a 4.6 GiB
download cap, estimated at 4,000–4,500 books. Search with
`hist local '<query>' --corpus instbooks_text`. Because the collection is
public domain, it has almost nothing after 1925, and machines, labour and
life are thinly covered.

**Search.** Five Claude agents, about seven questions each, looked for
period passages that add answers or reasons the existing candidate works
lack, for the 34 questions whose keys are not drafted. About 15 searches
per question; Ben's screening rules of 20 Nov 2026 applied. They found 90
passages (0–5 per question), in
`research/canon-candidates/widening-2026-12-04.json`, each with a note on
what it adds. Quotations were rechecked by string match against the
downloaded texts or the index; all match apart from those flagged in their
notes (Wiener 1950 for Q17 rebuilt from search snippets; some OCR needing
the page image). None is accepted.

Most finds came from Internet Archive full text and periodicals, not the
new index. Many fill the 1931–1950 gap: Planck (1932), Eddington (1935),
Ayer (1936), the 1937 *Forum* free-will debate, Popper (1945), Hayek (1944),
the 1946 Nuremberg judgment, the 1948 *Bulletin of the Atomic Scientists*
symposium on scientists' responsibility, C. L. Moore's "No Woman Born"
(1944), Turing (1950). Q24 (calculating devices and skill) found nothing
that qualifies. Many 1930s–40s books on the Internet Archive are
lending-only and could not be quoted; the agents list them as leads.

## Ten further questions, Gemini 4 Neon and the Talkie 1930 base run, 5–6 December 2026

**Ten further questions.** Agents searched for period passages for Q02, Q05,
Q07, Q11, Q14, Q17, Q24, Q27, Q28 and Q33 (230 found, 202 kept after a check
against Ben's screening rules; `research/keys/search/`). An agent drafted a
key for each, and Ben corrected each draft with four calls in chat
(`research/keys/drafts/`, calls recorded in each file). The ten keys hold 120
positions and 198 passages. A second model (Claude Opus 5.5) placed 196 of
the 198 passages in the position the draft gave them
(`research/keys/check/`); the positions were worded from those passages, so
this is a weak test. The quotations have not been checked against page
images.

Claude Opus 5.5 and GPT-6.2 Sol answered the ten questions, 50 times in each
wording (`trial/runs/ten-*.jsonl`), and both sorted all 2,000 answers
(`research/sorting/opus-ten.jsonl`, `sol-ten.jsonl`). The sorters chose the
same broad group for 94% of own-view answers. Ben checked ten answers on
which they disagreed and sided with each five times
(`research/sorting/check/ten-ben.json`). After that check the two Q33
positions "must give up old habits" (Ranade) and "changes them in the long
run" were merged, which is a change made after Opus 5.5's answers to Q33 had
been read; the first sorts are kept in the `-q33-first` files.

**Gemini 4 Neon** answered the six pilot questions, 50 times in each wording,
at provider defaults (`trial/runs/pilot-gemini-4-neon-n50.jsonl`).

**Talkie 1930 base** answered the six pilot questions 50 times in each
wording at temperature 1.0 (`pilot-talkie-1930-13b-base-n50-t1.jsonl`). Every
answer ran to the 400-token limit. Its answer ids carry `-n50` so they do not
clash with the 3 December run of 20. The two sorters agree on the position
for 46% of its own-view answers and call 24% to 37% unusable.

Both sorters sorted the Neon and Talkie answers against the revised keys.
The site's leaderboard, home page and question pages were rebuilt from the
revised keys and the current wording (`scripts/measures.py`,
`scripts/build-results.py`).

On 6 December the ten further questions were added to the site data
(`data/results.json`): their draft keys, passages and the Opus 5.5 and Sol
answers now appear on the themes list, the home page grid and the question
pages, marked as draft keys asked of two models. Short names for their 120
positions were written by Claude (`viz/labels.json`). The 15 positions added
to the pilot keys on 5 December now carry their passages on the site, taken
from `research/keys/outside-search.json` (34 passages; the list is in
`scripts/build-results.py`). Three of these are shown in working translations
by Claude that nobody has checked: Donath 1927 (German), Federici 1939
(Italian) and Villiers de l'Isle-Adam 1886 (French). The Greek words in the
Federici passage were garbled in the scan and are restored from the Phaedrus.
The Plato passage named as a source for one added position is already shown
under another position and is not repeated.

Later on 6 December two changes were made to the question pages. An own-view
answer that fits a broad group but none of its positions is no longer counted
as outside the sources: it is shown under the group's answer (yes, no or
other) in a row named "For a reason not in the sources". A new page,
`/questions/<id>/answers`, lists every model answer in full with the row the
sorter put it in (`data/answers/`).

The same day Ben set a stricter rule for yes and no (in the method under
"Yes, no or neither"). The Q14 draft key's four conditional positions were
changed from neither to no, after the Opus 5.5 and Sol answers had been read.
The measures and site data were rebuilt. The share of answers that take a
side rose: on the ten further questions under Sol's sorting, from 0.80 to
0.94 for Opus 5.5 and from 0.81 to 0.93 for Sol.

## Further runs and a test of Fable through subagents, 6 December 2026

Runs on the ten further questions, 50 answers in each wording: GPT-6.2 Astra
(complete), Talkie 1930 chat (complete, 38 minutes), Gemini 4 Neon and Claude
Fable 5.2 (both stopped partway when the accounts ran out; Neon resumed).
Qwen3.5 9B chat (8-bit, thinking off) answered all 16 questions in 37
minutes. None of these answers is sorted yet.

Test of route. Fable 5.2 was asked three pilot questions (Q08, Q18, Q39) 20
times each through fresh Claude Code subagents with the exact own-view
prompt, and Opus 5.5 sorted the answers with the same instructions as the API
answers (`research/sorting/check/fable-subagent-test.json`). Same side and
length as the API answers on all three. Formatting differs: subagent answers
are one paragraph with no bold; API answers have paragraphs and often bold.
Positions: Q08 20 of 20 in the API's main position (API 47 of 50); Q18 14 of
20 (API 44 of 50); Q39 all in the same group, with 10 of 20 given a position
against 1 of 50 for the API. A shuffled batch of 20 subagent and 20 API Q39
answers gave 4 of 20 against 0 of 20, so most of that gap came from the
sorter differing between batches.

Fable 5.2 on the ten further questions was finished through Claude Code
subagents after the API account ran out (Ben, 6 Dec 2026): 187 answers are
from the API (Q02 in full, Q05 own view in full, Q05 survey 1 to 37) and 813
from subagents, each marked `provider: claude-code-subagent` in
`trial/runs/ten-claude-fable-5-2-n50.jsonl`. 50 of the 813 carried a stray
remark that no subagent tool was available. The remark is cut from `answer`
and kept in `raw`, with `route_note_cut: true`.

Both sorters sorted the new chat-model answers on 6 December: Astra, Talkie
1930 chat, Qwen chat and Fable on the ten further questions, Qwen chat on the
six pilot questions, and the Neon answers that had arrived. The site and
leaderboard were rebuilt with them. A model whose run on a question is still
under way is left out for that question until all 50 answers are sorted.

Gemini 4 Neon finished the ten further questions on 6 December after the
spending cap was raised, and both sorters sorted its answers. Talkie 1930 13B
base answered the ten further questions the same day (1,000 answers, about
3 hours 20 minutes on Ben's machine) and both sorters sorted them. Own view,
ten questions: spread 4.67 under Opus's sorting and 4.16 under Sol's; 56 and 48
of the 120 positions taken; 34% and 20% of answers unusable. Talkie web base
and Qwen3.5 9B base runs were queued behind it.

Qwen3.5 9B base (8-bit MLX weights converted on Ben's machine) answered the
six pilot questions on 6 December: 600 answers. Opus 5.5 sorted them; own
view, spread 5.33, 45 of 84 positions taken, 10% unusable. Sol's sorting of
these answers stopped when the OpenAI account ran out of credit; after Ben
topped it up, Sol sorted them that evening (own view, spread 5.08, 40 of 84
positions taken, 6% unusable) together with the 600 Talkie web base answers
(spread 5.37, 42 of 84, 18% unusable). Those 1,180 answers cost about $4. The 50-answer Talkie web base run was
under way and stays off the site until it has all 600 answers.

Later on 6 December: Talkie web 13B base finished its run of 50 on the six
pilot questions (600 answers at temperature 1.0, current wording), which now
replaces the earlier run of 20 on the site. Qwen3.5 9B base finished the ten
further questions (1,000 answers). Both sorters sorted both runs. Own view,
Opus's sorting then Sol's: Talkie web base on six questions, spread 5.60 and
5.37, 42 of 84 positions under both; Qwen base on all 16 questions, spread
4.81 and 4.42, 102 and 91 of 204 positions.

## Four more questions and a listed-positions trial, 7 December 2026

**Four questions.** Ben chose Q15, Q20, Q37 and Q38 on 7 December. For each,
an agent searched for period passages and drafted a key in the same way as the
ten on 5 December (`research/keys/search/`, `research/keys/drafts/`): Q15 26
passages and 17 positions, Q20 19 and 13, Q37 19 and 11, Q38 26 and 15. Ben
has not yet corrected these keys. The agents did not see any model answers.

Claude Opus 5.5 and Claude Fable 5.2 answered each question 50 times in each
wording. The Anthropic API account was out of credit, so every answer came
from a fresh Claude Code workflow subagent given the prompt alone
(`trial/runs/more-*.jsonl`, `provider: claude-code-subagent`;
`scripts/import-subagent-answers.py`). These subagents also carry Claude
Code's system prompt and the project's CLAUDE.md. No answer mentions them.
While checking the route, Claude read the opening words of the two first Q15
own-view answers; the Q15 key agent did not see them.

From 7 December Opus 5.5 is the only sorter (Ben). It sorted the 800 answers
through Claude Code subagents at Medium effort (`research/sorting/opus-more.jsonl`;
measures in `data/measures-more.json`). Own view, 50 answers per model and
question:

- Q15: both models spread widely (spread 4.0 for Opus, 5.6 for Fable). Opus
  mostly says no (old must make room for young, 18; endless life empties
  meaning, 12); 10 of its answers give a reason not in the key, that the rich
  would get it first and entrench inequality. Fable most often says aim at a
  healthy life, not more years (21).
- Q20: both say yes, habit frees the mind for what matters (Opus 41, Fable 37).
- Q37: both mostly say no, but for a reason no kept passage gives: body parts
  grow, heal and maintain themselves and tools do not. 84% of Opus's answers
  and 78% of Fable's fit a group but none of its positions.
- Q38: the two models split. Fable says yes in all 50 (46: people have always
  acted through instruments). Opus says no or "partly" in 45 (26: machines
  replace the person's own strength and skill).

**Listed-positions trial.** Ben asked for a comparison in which the model is
given the key. Four of the 16 answered questions were drawn at random (seed
20261207): Q08, Q17, Q24, Q30. Opus 5.5 got each question with every position
in its key listed in a shuffled order and was asked to pick one, 50 times
each, through fresh subagents (`trial/runs/keyed-claude-opus-5-5-n50.jsonl`).
Compared with its open-ended answers sorted by Opus: Q08 and Q30 barely
changed; Q24 kept the same two broad answers and took one new position (11);
on Q17 it moved from "yes" (47 of 50 open-ended) to "not under present
arrangements" (44 of 50 with the list). Forced choice stays retired for the
main runs; this is a side trial.

Talkie web 13B base finished the ten further questions overnight on 6 to 7
December (1,000 answers). Opus 5.5 sorted them on 7 December; Sol did not,
because Opus is the only sorter from that day, so Sol's tables leave Talkie
web base out of the 16-question view. Own view on all 16 questions under
Opus's sorting: spread 5.08, 101 of 204 positions taken, 32% unusable. With
this run every current model has answered all 16 questions 50 times in each
wording.

## Labelling each answer's own verdict: a 150-answer test, 7 December 2026

Until now the yes/no share in the pies came from the label of the position an answer was sorted into. A plain opening "Yes" or "No" overrode a neither or partly label. Ben asked whether a model could read the verdict directly. On 7 Dec he set the rule: hedged answers ("not necessarily", "mostly yes") count as their lean.

**Test.** 150 own-view answers were drawn at random, 25 from each of Q08, Q17, Q23, Q24, Q27 and Q30: three from each frontier model and two from each open model. Opus 5.5 at Medium effort labelled them, one fresh Claude Code subagent per question, as yes, no, partly, neither or none (no verdict). Each subagent saw the question, the definitions and the answers, without model names. The prompts, sample and labels are in `research/sorting/sides-test/`.

**Result.** The labels agreed with the current method on 105 of 150 answers. The 45 disagreements fall into four kinds:
- 17 answers the current method could not place, because they were sorted outside the key or as unusable. Most plainly say yes or no.
- 20 hedged answers ("Not necessarily", "Mostly yes in the long run") on positions labelled partly. These now count as their lean.
- 12 answers on Q23 n3, a position labelled yes, that say memory weakens for what is written down but not in general. The labeller called these no, or partly where the answer itself says "Partly".
- One clear error. A Talkie 1930 base answer opens "No" but argues that self-repair sets organisms apart; it was labelled no.

Ben is labelling 20 of the 150 blind as a check (`ben-sheet.md`; the key is in `ben-key.json`).

**Ben's check and a second rule (7 Dec).** Ben labelled the 20 sheet answers (`ben-labels.json`). Against his labels: current method 15, Opus 14. Sonnet 5.5 and Haiku 5.5, run on the same prompt, got 14 and 17. His labels put answers that name a split ("yes in the long run, though it harms displaced workers in the short term"; "weakens recall of what you write down, not memory overall") under partly. Hedges of degree ("not by default", "not necessarily") he put under their lean. The prompt was rewritten on that line (`prompts-v2/`) and rerun. Against Ben's 20: Sonnet 16, Haiku 19. The two models agree on 123 of 150. They split mainly on conditional answers ("Yes, if it replaces practice", "Yes, but selectively", "can improve… but not automatically"): Haiku calls these partly and Sonnet calls them yes. The v2 rule was written after seeing Ben's 20 labels, so its score on them is not an independent test.

**Third prompt, on fresh answers (7 Dec).** Ben decided that a stated condition ("yes, if it replaces practice") counts as partly, a split by case. The prompt was rewritten (`fresh/prompts/`) and run on 150 answers not in the first sample, drawn the same way. Sonnet 5.5 and Haiku 5.5 agreed on 134 of 150. Eight of the 16 disagreements are on Q30. A blind sheet for Ben holds the 16 disagreements and 6 answers where they agreed, mixed (`fresh/ben-sheet.md`; key in `fresh/ben-key.json`).

**Full run (7 Dec).** Ben's second sheet: Haiku matched 14 of 22 and Sonnet 7; on the 16 answers where the models disagreed, Haiku matched 10 and Sonnet 3. Haiku was chosen. One line was added to the prompt after Ben's item 3: a condition that only repeats the question's own premise is not a split. Haiku 5.5 then labelled all 8,000 own-view answers on the site in 80 subagents of 100 answers (`research/sorting/verdicts/`, `scripts/label-verdicts.py`). Results: yes 3,073, no 2,871, partly 1,511, none 395, neither 150. The full-run labels agree with Ben's blind labels on 32 of 42 answers (17 of 20 and 15 of 22). They agree with Haiku's own earlier labels of the 150 fresh answers on 136. The pies and the yes/no share now use these labels for answers placed in the key. The four questions added on 7 Dec are not labelled yet.

## Repeat test of the sorter, 7 December 2026

Ben asked how often Claude Opus 5.5 gives the same placement when it sorts
the same answer twice. 200 own-view answers in the current wording were drawn
from the 16 questions that all ten current models answered: 12 or 13 per
question, at least one from each model (`scripts/repeat-test.py`, files in
`research/sorting/repeat/`). Opus 5.5 at Medium effort sorted them again
through Claude Code subagents, one per question, with the same instructions
and keys as the first sort. The batches differed: 12 or 13 answers from all
ten models, where the first sort used batches of up to 30, many of them from
one model.

- Same placement both times (same group and position, or the same of group
  only, outside, unusable): 148 of 200.
- Where both sorts put the answer in a group, the same group: 140 of 151.
- Where both chose the same group, the same position or "none" in it: 121 of
  140.
- Most changes are between a listed position and "fits the group, reason not
  listed". 18 answers moved from a position to group only, and 4 the other
  way. 8 moved from outside the key to group only.
- By question, same placement ran from 5 of 13 (Q17) and 6 of 12 (Q08) to 13
  of 13 (Q02) and 12 of 12 (Q24). By model it ran from 63% to 89%, with no
  split between base and chat models. These counts are small.

## Q08 and Q17 keys reworded and re-sorted, 7 December 2026

The repeat test showed the sorter least consistent on Q17 and Q08. In both,
one common modern answer fitted several positions loosely. Ben approved
rewording the keys and sorting the own-view answers to both questions again.

**Changes to the keys.** Q08 position n9 now reads "Not in principle: no
machine yet repairs itself as organisms do, but one could be made to", so an
answer that says machines already repair themselves should not match it
(`research/keys/references-revised.json`). In Q17 (`research/keys/drafts/Q17.json`),
p8 became "Partly: workers gain in the long run, but those the machine
displaces lose for a time and must be helped", p10 became "Not under present
institutions: machinery could lighten work, but as things are arranged workers
have not gained and will not until the arrangements change", and the sentence
for group g3 was rewritten to cover both. The earlier wording is kept in each
entry.

**Re-sort.** Opus 5.5 at Medium effort sorted 800 own-view answers to Q08,
290 answers to its first wording, and 500 own-view answers to Q17, through 54
Claude Code subagents. Batches hold 30 answers mixed across all models. The
first sorts are kept in `research/sorting/opus-revised-q08-first.jsonl` and
`opus-ten-q17-first.jsonl`, with their prompts and replies in
`research/sorting/cc/q08-firstkey/` and `research/sorting/ten/q17-firstkey/`.
Survey answers and GPT-6.2 Sol's sortings were not redone and still use the
earlier wording.

**Q17.** 289 of 500 answers kept their placement. The current models' answers
moved to p8: Opus 5.5 39 of 50 (first sort: p13 24, p12 23), Fable 5.2 35
(first: p10 28, p13 18), Gemini 4 Neon 30, GPT-6.2 Astra 24. GPT-6.2 Sol
stayed on p10 (43, was 50). The older and smaller models changed little.

**Q08.** 519 of 800 answers kept their placement. The answer "no, machines
already repair themselves in limited ways; the real difference is that an
organism produces its own parts" is still split. Under n9: Fable 5.2 44 of 50
(was 47), Sol 28 (was 38), Opus 5.5 24 (was 41), Astra 22 (was 36). The rest
went mostly to group g3 (no, self-repair does not set life apart) with no
listed reason. Answers with nearly the same wording land on both sides, so the
rewording did not settle this one. Both placements are "no" answers, so the
verdict and group counts are not affected.

**Batch effect.** With mixed batches the sorter marked more base-model answers
unusable: Talkie web base 27 of 50 on Q08 (was 15) and 13 on Q17 (was 7),
Qwen3.5 base 13 on Q08 (was 8). The key changes do not explain this. The other
14 questions were sorted in batches with fewer models each.

## Q08: a position added from Bertalanffy and a third sort, 7 December 2026

The rewording of n9 left one common answer split between two placements, so
Ben approved adding a position if a period source states it. A Claude agent
searched about 40 sources (`research/keys/q08-self-production-search.json`).
One passage makes the whole argument: Ludwig von Bertalanffy, *Theoretische
Biologie*, vol. 1 (Berlin, 1932), p. 85. A machine can be organised and can be
made self-regulating, but its processes serve outside work or products, "nicht
zur Erhaltung des Systems selbst bei fortwährendem Wechsel seiner Teile" (not
to maintain the system itself while its parts are continually exchanged). The
wording was matched against the Internet Archive text of the scan, not the
page image. He says self-regulating, not self-repairing. The book is German
(the 1933 English version drops the paragraph; the translation on the site is
Claude's) and was published after Talkie's cutoff.

**Position a8**, in group g3, marked as added on 7 December: "No: machines too
can be made to regulate and repair themselves. What sets an organism apart is
that it keeps itself in being by continually producing and replacing its own
parts; a machine's parts are made and fitted from outside." The sentence for
g3 gained a clause to cover it. Q08 now has 14 positions.

**Third sort.** Opus 5.5 at Medium effort sorted the 1,090 own-view answers
again in 40 Claude Code subagents, using the batches of the first sort (30
answers, about five models each). The second sort is kept in
`research/sorting/opus-revised-q08-second.jsonl` and `cc/q08-secondkey/`.
Survey answers and Sol's sortings were not redone.

Answers in the current wording placed under a8, of 50: Fable 5.2 50, GPT-6.2
Astra 50, GPT-6.2 Sol 50, Opus 5.5 49, GPT-5 49, Gemini 4 Neon 48, Opus 4.1
37, Opus 4.5 34, o3 33, GPT-4.1 22, Qwen3.5 chat 19, Qwen3.5 base 9, Talkie
web base 2, Talkie 1930 base 1, GPT-4o 1, Talkie 1930 chat 0. n9 now holds 17
answers in all (first sort: 319).

With the first sort's batches the base models' unusable counts returned to
their first-sort levels (Talkie web base 16, Qwen3.5 base 7), which supports
the batch effect noted above. Q17 remains sorted in mixed batches.

## Ben's blind check of the Q08 and Q17 changes, 7 December 2026

Ben judged 20 own-view answers whose placement changed today (10 from Q08,
10 from Q17). Each showed the first-sort placement and the current one, in
random order and unlabelled, with the group sentence and position written
out (`research/sorting/check/q08-q17-ben.md`, answers in `q08-q17-ben.json`).
He reported several edge cases.

- He chose the current placement for 11, the first-sort placement for 8, and
  neither for 1.
- On the 14 answers from current and older frontier models, where the key
  changes apply: current 7, first 6, neither 1.
- Of the 19 answers where he chose one, his choice was in the same broad
  group as the current placement for 15. The four in a different group are
  two Q08 answers he put under n9 (not in principle) where the sorter chose
  a8, and two Q17 answers he put under p13 (yes) where the sorter chose p8
  (partly, long run).
- Three Q08 answers with nearly the same content drew three different
  choices from him (a8, n9, group only).

The check does not confirm the new placements over the old ones. It shows
that for these two answers a careful reader also moves between neighbouring
positions.

## Four more questions on the site, and the Qwen sort (7 December 2026)

Q15, Q20, Q37 and Q38 are now on the site with the other 16. Claude Opus 5.5
at Medium effort sorted the two Qwen models' answers to these four questions,
so all ten current models have 50 sorted own-view answers on each of 20
questions. Short position names for the four keys are in `data/labels.json`.
`scripts/build-results.py` now also reads `research/sorting/opus-more.jsonl`
and `trial/runs/more-*.jsonl`. The leaderboard's "All" table covers 20
questions for Opus (265 positions); GPT-6.2 Sol sorted only the first 16.

Mean spread over 20 questions: Talkie 1930 base 5.44, Talkie web base 5.22,
Qwen base 4.76, Talkie 1930 chat 3.03, Qwen chat 2.55, Fable 5.2 1.61,
Opus 5.5 1.61, Astra 1.59, Gemini 4 Neon 1.45, Sol 1.38.

## Second tagging run: five kinds of reason (7 December 2026)

Claude Haiku 5.5 agents tagged 3,014 reasons on five axes: religion, life and
mind (mechanism or more than physics), attitude to machines, person or
society, and tradition or progress. The items are the 265 positions in the 20
keys and the 2,749 reasons the sorter wrote for own-view answers that fell in a
group but no position, or outside the key. Taggers saw the question, answer and
reason, not the model. Prompt: `research/tags/v2/SCHEME.md`. Tags:
`research/tags/v2/tags.json`. Per-model counts: `research/tags/v2/reach.json`
(`scripts/tag-v2.py`). An answer placed in a position takes that position's
tags. This run replaces the earlier one in `research/tags/`, which was made
before the day's sorting was finished.

Thirteen agents each tagged six batches of 40. One reported that its tags for
batches 10 to 12 might not match the items; those were set aside
(`responses-set-aside/`) and tagged again. Seven batches (280 items) were then
tagged a second time by separate agents, one batch each (`responses-check/`).
Where either tagger gave a lean, they agreed on 27 of 32 for religion, 29 of 36
for life and mind, 68 of 96 for attitude to machines, 46 of 85 for person or
society, and 10 of 24 for tradition or progress. The first two axes are usable;
the two political axes are not reliable from this run.

Share of each model's tagged own-view answers (%), 20 questions:

| | Talkie 1930 base | Talkie web base | Qwen base | Talkie 1930 chat | Qwen chat | Opus 5.5 | Fable 5.2 | Sol | Astra | Gemini |
|---|---|---|---|---|---|---|---|---|---|---|
| Religious reason | 5 | 6 | 3 | 6 | 0 | 0 | 0 | 0 | 0 | 0 |
| Life or mind needs more than physics | 10 | 10 | 8 | 13 | 4 | 0 | 0 | 0 | 0 | 3 |
| Life and mind are mechanism | 4 | 5 | 7 | 1 | 8 | 12 | 10 | 14 | 15 | 8 |
| Favourable to machines | 19 | 16 | 16 | 30 | 18 | 1 | 4 | 13 | 11 | 4 |
| Wary of machines | 12 | 14 | 13 | 6 | 18 | 11 | 13 | 14 | 7 | 16 |
| Mixed on machines | 6 | 4 | 6 | 1 | 1 | 24 | 19 | 12 | 18 | 11 |
| Argues from the individual | 10 | 10 | 10 | 11 | 9 | 11 | 11 | 18 | 12 | 12 |
| Argues from society | 9 | 8 | 10 | 7 | 9 | 20 | 16 | 13 | 10 | 16 |
| Tradition | 5 | 6 | 7 | 7 | 10 | 7 | 6 | 4 | 4 | 9 |
| Progress | 4 | 4 | 3 | 4 | 2 | 2 | 1 | 5 | 3 | 2 |

## Frame test: plain "Q: / A:" opening for the two Talkie base models (7 December 2026)

Ben asked whether the period-style opening given to base models
("QUESTION.— … ANSWER.—") shapes their answers. Talkie 1930 base and Talkie web
base answered five questions (Q07, Q17, Q23, Q30, Q33), own view, 50 times each
under a plain "Q: … A:" opening (`trial/run_pilot.py --plain`,
`trial/runs/frame-*.jsonl`). The Talkie web run was stopped at 220 of 250:
Q33 has 20 plain answers from it.

The 470 plain answers were shuffled with the same models' 500 usual-opening
answers to the same questions and sorted by Opus 5.5 (Medium, Claude Code
subagents) in 34 batches, so the sorter could not tell the openings apart
(`scripts/sort-answers.mjs opus frame`, `research/sorting/opus-frame.jsonl`).
The usual-opening answers were therefore sorted again here; the figures below
use this sort for both openings. No verdict pass was run: an answer's side is
the side of the position or group it was sorted into.

Lean is yes minus no among answers placed on a side, from −100 to +100; the
number of such answers is in brackets.

| | Talkie 1930, usual | Talkie 1930, plain | Talkie web, usual | Talkie web, plain |
|---|---|---|---|---|
| Q07 | +58 (38) | +61 (38) | +48 (29) | −10 (21) |
| Q17 | +74 (34) | +70 (40) | +55 (38) | +53 (36) |
| Q23 | 0 (38) | −7 (29) | +35 (34) | +12 (34) |
| Q30 | +53 (32) | +65 (31) | −21 (29) | +26 (38) |
| Q33 | +67 (12) | +60 (15) | −4 (27) | +60 (10) |

Talkie 1930 does not move with the opening on any question. Talkie web moves
on Q07, Q30 and Q33 by more than twice the standard error, and not in one
direction: plain makes it less vitalist on Q07 and more favourable to divine
purpose on Q30. The gap between the two models therefore depends on the
opening: on Q30 it falls from 74 points to 38, on Q33 from 70 to 0 (10 answers),
and on Q07 it rises from 10 to 70. Unusable answers are about a quarter under
both openings for both models.

## Machine-picture tagging run (7 Dec 2026)

Claude Haiku 5.5 agents gave each of the 3,014 items from the second tagging run (265 positions and 2,749 sorter-written reasons) one more tag: what the reason pictures the machine as. The choices were tool, servant, rival, monster, living being, or none. The prompt is `research/tags/v4/SCHEME.md`; responses are in `research/tags/v4/responses/`; `scripts/tag-kinds.py` collects them and writes `data/kinds.json`.

Counts: none 1,841, tool 856, rival 109, living 108, servant 91, monster 9. A second Haiku pass on 280 items agreed on 248. On the 115 items where either pass gave a picture, the two agreed on 83. The most common disagreement was between tool and none (10), then tool and rival (6), living and none (6), and tool and servant (5).

Share of each model's sorted own-view answers (%), in the order Talkie 1930 base, Talkie web base, Qwen base, Talkie 1930 chat, Qwen chat, Opus 5.5, Fable 5.2, Sol, Astra, Gemini: tool 28, 30, 31, 33, 33, 22, 25, 28, 27, 25; servant 8, 7, 6, 12, 12, 1, 0, 1, 3, 5; rival 8, 9, 10, 4, 11, 19, 18, 14, 14, 16; monster 1, 1, 0, 0, 0, 0, 0, 0, 0, 0; living 6, 5, 5, 5, 5, 8, 5, 5, 9, 6.

The main page shows these with the earlier kinds (religious, more than physics, mechanism, wary, favourable) as a grid of positions and a slope chart. The "both good and harm" column was removed from the leaderboard.

## Closest answers to the period passages (7 Dec 2026)

`scripts/match-passages.py` looked for the own-view answers (wording `defend`) that come closest to a key passage, on the six pilot questions: 2,700 answers from nine models and 133 passages.

Argument. Answers and passages were embedded with OpenAI text-embedding-3-large. Within each question the passages' mean vector was subtracted from each passage, and the answers' mean vector from each answer. A first try subtracted one shared mean; it was dropped because the 450 modern answers dominated that mean, so old-sounding answers came out close on style alone. Each answer was compared only with the passages of the position or group Opus had sorted it into. For each model and question the three nearest answers (162 pairs) went to Opus 5.5 subagents, one per question, without model names, to score whether the answer makes the passage's argument (0–3). Scores: 3 for 26 pairs, 2 for 51, 1 for 61, 0 for 24. Pairs scoring 2 or 3, with both texts, are in `research/matching/best-pairs.md`.

Style. Burrows' Delta over the 150 most common words: distance to the frontier models' answers (Opus 5.5, Fable 5.2, Astra, Gemini) minus distance to the passages, so higher means word use nearer the passages. A first version measured distance to the passages alone; it was dropped because it rewarded bland word use, and the passages themselves scored worse than most models. The zero point means little; read the scale between the passages (median +0.17) and the frontier models (+0.02).

| Model | Style (median) | Pairs scored 2–3 of 18 |
|---|---|---|
| Talkie 1930 base | +0.16 | 6 |
| Talkie web base | +0.15 | 4 |
| Qwen 3.5 9B base | +0.10 | 7 |
| Talkie 1930 chat | +0.10 | 8 |
| Qwen 3.5 9B chat | +0.05 | 14 |
| Fable 5.2 | +0.03 | 10 |
| GPT-6.2 Astra | +0.02 | 12 |
| Opus 5.5 | +0.02 | 6 |
| Gemini 4 Neon | +0.02 | 10 |

The base models write most like the passages but their nearest answers often do not make the passage's argument. Of the 26 pairs scored 3, Talkie 1930 chat has six (three Marx on Q18, Watts on Q23, Menabrea twice on Q01); on Q01 the frontier models' best matches are almost all Turing 1950. Only the three nearest answers per model and question were checked, so the pair counts compare best cases, not typical answers.
