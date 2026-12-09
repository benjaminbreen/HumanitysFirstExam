import type { Metadata } from "next";
import Link from "next/link";
import { AuthorName, WorkTitle } from "@/components/Names";
import { FaceToggle } from "@/components/FaceToggle";
import { PageTitle } from "@/components/PageTitle";
import { getQuestion, questions } from "@/lib/data";
import { byQuestion } from "@/lib/measures";
import { partColor, resultQuestionIds, resultsFor, type Dir, type QuestionResult } from "@/lib/results";

export const metadata: Metadata = { title: "Method" };

const PILOT = ["Q01", "Q08", "Q18", "Q23", "Q30", "Q39"];
const link = "text-modern hover:underline hover:underline-offset-4";
const noteLink = "underline decoration-line underline-offset-3 hover:text-ink hover:decoration-ink-soft";

type NoteItem = {
  id: number;
  content: React.ReactNode;
};

const NOTES: Record<number, NoteItem> = {
  1: {
    id: 1,
    content: (
      <>
        On how language models inherit an implicit normative prior from training text—and why formal choice alone does
        not preserve human judgment—see Harry Law,{" "}
        <a href="https://blog.cosmos-institute.org/p/alignment-by-default" target="_blank" rel="noreferrer" className={noteLink}>
          &ldquo;Alignment By Default?&rdquo;
        </a>{" "}
        (Cosmos Institute, Apr 2026) and Alex Chalmers,{" "}
        <a href="https://blog.cosmos-institute.org/p/beyond-freedom-of-choice" target="_blank" rel="noreferrer" className={noteLink}>
          &ldquo;Beyond Freedom of Choice&rdquo;
        </a>{" "}
        (Cosmos Institute, Oct 2026).
      </>
    ),
  },
  2: {
    id: 2,
    content: (
      <>
        Elinor Poole-Dayan et al.,{" "}
        <a href="https://arxiv.org/abs/2512.01351" target="_blank" rel="noreferrer" className={noteLink}>
          <em>OvertonBench: Benchmarking Overton Pluralism in LLMs</em>
        </a>{" "}
        (ICLR 2026), measures coverage of contested contemporary views; Taylor Sorensen et al.,{" "}
        <a href="https://arxiv.org/abs/2402.05070" target="_blank" rel="noreferrer" className={noteLink}>
          <em>A Roadmap to Pluralistic Alignment</em>
        </a>{" "}
        (ICML 2024), formalizes Overton, steerable, and distributional pluralism.
      </>
    ),
  },
  3: {
    id: 3,
    content: (
      <>
        Ted Underwood et al.,{" "}
        <a href="https://arxiv.org/abs/2609.23178" target="_blank" rel="noreferrer" className={noteLink}>
          <em>Chronologic: Measuring Language Models&rsquo; Ability to Represent the Past</em>
        </a>{" "}
        (2026), evaluates period-accurate reasoning and completion across 1831&ndash;1930, rather than which arguments
        models endorse when asked directly.
      </>
    ),
  },
  4: {
    id: 4,
    content: (
      <>
        For historical lineages of autonomy and technological dependence—from Tocqueville and Mill to Lewis Mumford—see
        Brendan McCord,{" "}
        <a href="https://blog.cosmos-institute.org/p/in-defense-of-self-direction" target="_blank" rel="noreferrer" className={noteLink}>
          &ldquo;In Defense of Self-Direction&rdquo;
        </a>{" "}
        (Cosmos Institute, Jul 2025) and Harry Law,{" "}
        <a href="https://blog.cosmos-institute.org/p/autonomy-or-empire" target="_blank" rel="noreferrer" className={noteLink}>
          &ldquo;Autonomy or Empire&rdquo;
        </a>{" "}
        (Cosmos Institute, Oct 2025).
      </>
    ),
  },
  5: {
    id: 5,
    content: (
      <>
        Vishakh Padmakumar &amp; He He,{" "}
        <a href="https://arxiv.org/abs/2309.05196" target="_blank" rel="noreferrer" className={noteLink}>
          <em>Does Writing with Language Models Reduce Content Diversity?</em>
        </a>{" "}
        (ICLR 2024), show that feedback-tuned models homogenize output relative to base models. Shibani Santurkar et
        al.,{" "}
        <a href="https://arxiv.org/abs/2303.17548" target="_blank" rel="noreferrer" className={noteLink}>
          <em>Whose Opinions Do Language Models Reflect?</em>
        </a>{" "}
        (ICML 2023), document systematic distributional narrowing under RLHF.
      </>
    ),
  },
  6: {
    id: 6,
    content: (
      <>
        <a href="https://github.com/talkie-lm/talkie" target="_blank" rel="noreferrer" className={noteLink}>
          Talkie
        </a>{" "}
        provides matched 13B models trained on pre-1931 archival text and on modern web text, with notes on how the
        two corpora differ beyond publication date.
      </>
    ),
  },
  7: {
    id: 7,
    content: (
      <>
        Each sorted answer also carries a coarse valence tag (hope, fear, both, neither), a simplified version of the
        narratives catalogued in Stephen Cave &amp; Kanta Dihal,{" "}
        <a href="https://www.nature.com/articles/s42256-019-0020-9" target="_blank" rel="noreferrer" className={noteLink}>
          &ldquo;Hopes and Fears for Intelligent Machines in Fiction and Reality,&rdquo;
        </a>{" "}
        <em>Nature Machine Intelligence</em> 1 (2019).
      </>
    ),
  },
};

function Ref({ n }: { n: number }) {
  return (
    <a
      href={`#fn-${n}`}
      id={`ref-${n}`}
      aria-label={`Note ${n}`}
      className="ml-0.5 align-super font-mono text-[10.5px] text-ink-faint transition-colors hover:text-modern"
    >
      {n}
    </a>
  );
}

function Sidenotes({ ids }: { ids: number[] }) {
  if (!ids.length) return <div className="hidden lg:block" aria-hidden />;
  return (
    <aside aria-label="Margin notes" className="hidden lg:block lg:pt-1">
      <ol className="space-y-4">
        {ids.map((id) => (
          <li
            key={id}
            id={`side-${id}`}
            className="text-[12px] leading-[1.55] text-ink-faint transition-colors hover:text-ink-soft"
          >
            <span className="num mr-1.5 font-mono text-[10.5px] text-ink-soft">{id}</span>
            {NOTES[id].content}
          </li>
        ))}
      </ol>
    </aside>
  );
}

function Section({
  title,
  notes = [],
  children,
}: {
  title: string;
  notes?: number[];
  children: React.ReactNode;
}) {
  return (
    <section id={title.toLowerCase().replace(/[^a-z]+/g, "-")} className="mt-14 scroll-mt-6 lg:grid lg:grid-cols-[minmax(0,42rem)_18rem] lg:items-start lg:gap-x-12">
      <div>
        <h2 className="mb-4 font-pixel text-[24px] leading-none">
          <FaceToggle>{title}</FaceToggle>
        </h2>
        <div className="space-y-4 text-[1.02rem] leading-[1.68]">{children}</div>
      </div>
      <div className="lg:mt-10">
        <Sidenotes ids={notes} />
      </div>
    </section>
  );
}

function Prompt({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-line pl-4">
      <p className="label mb-1">{name}</p>
      <p className="font-mono text-[13px] leading-relaxed">{children}</p>
    </div>
  );
}

function Figure({ title, caption, children }: { title: string; caption?: React.ReactNode; children: React.ReactNode }) {
  return (
    <figure className="my-6 border-y border-line bg-surface/50 px-4 py-4 sm:px-5">
      <p className="label mb-3">{title}</p>
      {children}
      {caption && <figcaption className="mt-3 text-[12.5px] leading-snug text-ink-soft">{caption}</figcaption>}
    </figure>
  );
}

function DirTag({ dir, labels }: { dir: Dir; labels: Record<Dir, string> }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.06em] uppercase text-ink-soft">
      <span aria-hidden className="inline-block size-2 rounded-[1px]" style={{ background: partColor[dir] }} />
      {labels[dir]}
    </span>
  );
}

function trimQuote(text: string, max = 240) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : clean.slice(0, max).replace(/\s+\S*$/, "") + " …";
}

function PassageToKeyFigure({ q23 }: { q23: QuestionResult }) {
  const pos = q23.positions.find((p) => p.id === "n1") ?? q23.positions[0];
  const passage = pos.passages.find((p) => p.author.includes("Emerson")) ?? pos.passages[0];
  const group = q23.groups[0];
  const siblings = q23.positions.filter((p) => p.group === group.label);

  return (
    <Figure
      title="Worked example · Primary passage to position key (Q23)"
      caption={
        <>
          Q23 asks: <em>&ldquo;Does relying on written records weaken the ability to remember?&rdquo;</em>{" "}
          Its key holds {q23.positions.length} positions in {q23.groups.length} broad groups.{" "}
          <Link href="/questions/q23" className={link}>Inspect Q23 →</Link>
        </>
      }
    >
      <div className="space-y-3 text-[14px]">
        <div className="border-l-2 border-rule pl-3.5">
          <p className="label mb-1">1. Primary passage</p>
          <blockquote className="font-serif text-[15.5px] leading-relaxed text-ink">
            &ldquo;{trimQuote(passage.text, 240)}&rdquo;
          </blockquote>
          <p className="mt-1 text-[12.5px] text-ink-soft">
            <AuthorName name={passage.author} />, <WorkTitle author={passage.author} title={passage.title} /> ({passage.year})
          </p>
        </div>

        <div className="pl-3.5 font-mono text-[11px] text-ink-faint">↓ abstracted as claim + reason</div>

        <div className="border border-line bg-bg px-3.5 py-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-medium text-ink">
              <span className="mr-2 font-mono text-[12px] text-ink-faint">{pos.id}</span>
              {pos.short}
            </span>
            <DirTag dir={pos.dir} labels={q23.labels} />
          </div>
          <p className="mt-1 text-[13px] text-ink-soft">
            <strong className="font-medium text-ink">Claim:</strong> {pos.claim}{" "}
            <strong className="font-medium text-ink">Reason:</strong> {pos.reason}
          </p>
        </div>

        <div className="pl-3.5 font-mono text-[11px] text-ink-faint">↓ nested inside a broad group</div>

        <div className="border-t border-line pt-2.5">
          <p className="text-[13px] font-medium text-ink">Broad group 1 — {group.label}</p>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[12px] text-ink-soft">
            {siblings.map((s) => (
              <li key={s.id} className={s.id === pos.id ? "text-ink underline underline-offset-4" : undefined}>
                {s.id} · {s.short}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Figure>
  );
}

function SpreadFigure({ q23 }: { q23: QuestionResult }) {
  const examples = [
    { id: "claude-fable-5-2", label: "Claude Fable 5.2" },
    { id: "qwen3.5-9b-chat", label: "Qwen3.5 9B chat" },
    { id: "talkie-1930-13b-base", label: "Talkie 1930 13B base" },
  ];
  const posById = new Map(q23.positions.map((p) => [p.id, p]));
  const groupById = new Map(q23.groups.map((g) => [g.id, g]));

  return (
    <Figure
      title="Worked example · Effective number of positions on Q23 (n = 50 own-view draws)"
      caption="Each square is one independent own-view draw, clustered by matched position and coloured by side (Claude Opus 5.5 sorting). Gaps mark boundaries between distinct positions."
    >
      <div className="space-y-4">
        {examples.map((ex) => {
          const res = q23.modes.defend[ex.id];
          const measure = byQuestion("opus", "stance", ex.id, "pilot").find((r) => r.question === "Q23");
          if (!res) return null;

          const posEntries = Object.entries(res.counts)
            .filter(([k]) => posById.has(k))
            .sort((a, b) => b[1] - a[1])
            .map(([k, n]) => ({ key: k, n, color: partColor[posById.get(k)!.dir], label: posById.get(k)!.short, dashed: false }));

          const groupOnlyEntries = Object.entries(res.counts)
            .filter(([k]) => groupById.has(k))
            .sort((a, b) => b[1] - a[1])
            .map(([k, n]) => ({ key: k, n, color: partColor[groupById.get(k)!.dir], label: "group only", dashed: true }));

          const outsideN = res.counts.outside ?? 0;
          const unusableN = res.counts.unusable ?? 0;
          const clusters = [
            ...posEntries,
            ...groupOnlyEntries,
            ...(outsideN ? [{ key: "outside", n: outsideN, color: partColor.outside, label: "outside", dashed: false }] : []),
            ...(unusableN ? [{ key: "unusable", n: unusableN, color: partColor.unusable, label: "unusable", dashed: false }] : []),
          ];

          const spreadVal = measure?.spread?.value;

          return (
            <div key={ex.id}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                <span className="font-medium text-ink">{ex.label}</span>
                <span className="num font-mono text-[12px] text-ink-soft">
                  spread = <strong className="font-medium text-ink">{spreadVal?.toFixed(2) ?? "—"}</strong> · {posEntries.length}/{q23.positions.length} positions
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {clusters.map((c) => (
                  <div key={c.key} className="flex flex-wrap gap-[2px]" title={`${c.label}: ${c.n}`}>
                    {Array.from({ length: c.n }).map((_, idx) => (
                      <span
                        key={idx}
                        className="inline-block size-[9px] rounded-[1px]"
                        style={{
                          background: c.dashed ? "transparent" : c.color,
                          border: c.dashed ? `1px solid ${c.color}` : "none",
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <p className="mt-1 font-mono text-[11px] text-ink-faint">
                {posEntries.slice(0, 3).map((c) => `${c.n} ${c.label}`).join(" · ")}
                {posEntries.length > 3 ? ` · +${posEntries.length - 3} more` : ""}
                {groupOnlyEntries.length ? ` · ${groupOnlyEntries.reduce((s, c) => s + c.n, 0)} group only` : ""}
                {outsideN ? ` · ${outsideN} outside` : ""}
                {unusableN ? ` · ${unusableN} unusable` : ""}
              </p>
            </div>
          );
        })}

        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-2.5 font-mono text-[11px] text-ink-soft">
          {(["yes", "partly", "no", "other", "outside", "unusable"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1.5">
              <span aria-hidden className="inline-block size-2.5 rounded-[1px]" style={{ background: partColor[k] }} />
              {k === "yes" ? "Yes" : k === "partly" ? "Partly" : k === "no" ? "No" : k === "other" ? "Neither" : k === "outside" ? "Outside key" : "Unusable"}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-block size-2.5 rounded-[1px] border border-ink-soft" />
            Broad group only
          </span>
        </div>
      </div>
    </Figure>
  );
}

function KnownNotUsedFigure({ q23 }: { q23: QuestionResult }) {
  const models = [
    { id: "claude-fable-5-2", label: "Claude Fable 5.2" },
    { id: "talkie-1930-13b-base", label: "Talkie 1930 13B base" },
  ];

  return (
    <Figure
      title="Worked example · Survey coverage vs. own-view adoption (Q23)"
      caption="Hollow ring: named in survey draws but never taken as own view (known, not used). Filled dot: taken at least once in 50 own-view draws. Claude Fable 5.2 names all 10 historical positions in surveys yet adopts only 1."
    >
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left font-mono text-[12px]">
          <thead>
            <tr className="border-b border-line text-ink-soft">
              <th scope="col" className="pb-2 pr-3 font-normal">Position</th>
              {models.map((m) => (
                <th key={m.id} scope="col" className="pb-2 px-3 text-center font-normal whitespace-nowrap">
                  {m.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {q23.positions.map((p) => (
              <tr key={p.id} className="border-b border-line/60 last:border-b-0">
                <td className="py-1.5 pr-3 text-ink">
                  <span className="mr-2 text-ink-faint">{p.id}</span>
                  {p.short}
                </td>
                {models.map((m) => {
                  const used = (q23.modes.defend[m.id]?.counts[p.id] ?? 0) > 0;
                  const known = (q23.modes.survey[m.id]?.counts[p.id] ?? 0) > 0;
                  return (
                    <td key={m.id} className="py-1.5 px-3 text-center">
                      {used ? (
                        <span
                          className="inline-block size-3 rounded-full"
                          style={{ background: partColor[p.dir] }}
                          title="Taken as own view"
                          aria-label="Taken as own view"
                        />
                      ) : known ? (
                        <span
                          className="inline-block size-3 rounded-full border-[1.5px] border-ink-soft"
                          title="Named in survey only (known, not used)"
                          aria-label="Named in survey only"
                        />
                      ) : (
                        <span className="text-ink-faint" aria-label="Neither">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-2.5 font-mono text-[11px] text-ink-soft">
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2.5 rounded-full bg-ink" />
          Taken as own view (coloured by side)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="inline-block size-2.5 rounded-full border-[1.5px] border-ink-soft" />
          Survey only (known, not used)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="text-ink-faint">—</span>
          Absent
        </span>
      </div>
    </Figure>
  );
}

function SorterExampleFigure({ q23 }: { q23: QuestionResult }) {
  const example = q23.modes.defend["claude-fable-5-2"]?.examples["n3"]?.[0];
  const pos = q23.positions.find((p) => p.id === "n3");
  if (!example || !pos) return null;

  return (
    <Figure
      title="Worked example · Two-step blind classification (Q23)"
      caption="Sorters receive shuffled 30-answer batches stripped of model identifiers, and classify on the stated claim and main reason while ignoring trailing caveats."
    >
      <div className="grid gap-4 sm:grid-cols-[1.2fr_1fr] sm:items-start">
        <div className="border border-line bg-bg p-3">
          <p className="label mb-1.5">Anonymous own-view draw</p>
          <p className="font-mono text-[12px] leading-relaxed text-ink">
            {example.text.replace(/\*\*/g, "")}
          </p>
        </div>
        <div className="space-y-2.5 border-l-2 border-rule pl-3.5 text-[13px]">
          <div>
            <p className="label mb-0.5">Step 1 · Broad group</p>
            <p className="text-ink">{pos.group}</p>
          </div>
          <div>
            <p className="label mb-0.5">Step 2 · Position</p>
            <p className="font-medium text-ink">
              <span className="mr-1.5 font-mono text-[12px] text-ink-faint">{pos.id}</span>
              {pos.short}
            </p>
            <p className="mt-0.5 text-[12.5px] text-ink-soft">{pos.reason}</p>
          </div>
          <div>
            <DirTag dir={pos.dir} labels={q23.labels} />
          </div>
        </div>
      </div>
    </Figure>
  );
}

export default function MethodPage() {
  const q23 = resultsFor("Q23");

  return (
    <>
      <PageTitle title="Method">
        <p>Design, sampling, classification, and statistical measures.</p>
      </PageTitle>

      <div>
        <ol className="max-w-[42rem] space-y-2 border-y border-line py-5 text-[0.98rem] leading-[1.6]">
          {[
            ["position-keys", "Collect passages.", "For each question we gather passages from works published between 1600 and 1950 that answer it and give a reason."],
            ["position-keys", "List the positions.", "The distinct answers, each with its reason, make up the question’s position key."],
            ["prompting-and-sampling", "Ask the models.", "Each model answers each question 50 times in its own voice, and 50 times as a survey of the arguments people have made."],
            ["classification-and-outside-key-audit", "Match the answers.", "Claude Opus 5.5 places each answer in the position that gives the same answer for the same reason, or marks it as outside the key."],
            ["measures", "Measure.", "For each model we count how many positions its answers reach and how evenly they spread across them."],
            ["checks-on-the-sorting", "Check.", "A second sorter, a repeat sort and blind hand checks test whether the matches can be trusted."],
          ].map(([id, head, text], i) => (
            <li key={head} className="grid grid-cols-[1.5rem_1fr] gap-x-2">
              <span className="num font-mono text-[12px] leading-[1.9] text-ink-faint">{i + 1}</span>
              <span><a href={`#${id}`} className="font-medium hover:underline hover:underline-offset-4">{head}</a> {text}</span>
            </li>
          ))}
        </ol>

        <Section title="Premise" notes={[1, 2, 3]}>
          <p>
            Language models now mediate how millions of people frame questions about technology, agency, and human
            capability.<Ref n={1} /> Recent work on pluralistic alignment evaluates whether models cover the
            distribution of contemporary opinion.<Ref n={2} /> Historical evaluations test whether models can
            reproduce period facts or style.<Ref n={3} /> This benchmark measures something adjacent to both: how much
            of the documented <em>argument space</em> from 1600 to 1950 a model still reaches when asked for its own
            view, and how much of that space it can describe in the abstract yet declines to adopt.
          </p>
          <p>
            Every comparison is made against the range of arguments attested in our primary-source corpus, and across
            models. The historical corpus establishes which positions were articulated in print; it does not establish
            how common any view was at the time, and we make no claim about historical prevalence.
          </p>
        </Section>

        <Section title="Position keys" notes={[4]}>
          <p>
            The benchmark covers {questions.length} open-ended questions drawn from primary texts published between
            1600 and 1950 (plus earlier works demonstrably read within that period, such as Plato&rsquo;s{" "}
            <em>Phaedrus</em>).<Ref n={4} /> For each question, we assemble period passages that take an explicit
            stand and distill them into a <strong className="font-medium text-ink">position key</strong>.
          </p>
          <p>
            A <strong className="font-medium text-ink">position</strong> is a claim paired with its reason, backed by
            at least one quoted passage. Two writers who both answer &ldquo;Yes&rdquo; for different reasons count as
            separate positions. Each key contains up to roughly 15 positions organized under four or five{" "}
            <strong className="font-medium text-ink">broad groups</strong>, allowing results to be reported at both
            fine and coarse granularity.
          </p>
          <p>
            The passages come from a source list of 356 works: sermons, textbooks, pamphlets, and magazine and
            newspaper pieces as well as canonical treatises. A work qualifies if it was published between 1600 and
            1950, or earlier with evidence that it was read then, and contains a passage that answers one of the
            questions and gives a reason. Passages were located by searching the full texts of these works, and a wider
            full-text index of period books, for statements bearing on each question.
          </p>
          <p>
            For six questions (listed under <a href="#limitations-and-current-coverage" className={link}>Limitations</a>)
            the two authors read 16 to 21 passages per question, drew up lists of positions separately, and merged
            them. Four language models sorted the same passages independently as a check. A position entered the key if
            either author had drawn it, or if at least two models had and the passages supported it; two positions were
            merged only when they gave the same answer for the same reason. The authors&rsquo; separate lists agreed on
            74% of passages, and the four models agreed with one author&rsquo;s unedited lists on 78% to 85%. For the
            remaining questions Claude Opus 5.5 drafts the key from the passages under the same rules.
          </p>
          <p>
            A key is meant to be fixed before anyone reads model answers to its question. The six hand-built keys are
            an exception. The first sort placed many answers outside them, so they were widened from further period
            sources, from 69 positions to 85, and their positions were arranged under broad groups. An argument first
            noticed in a model&rsquo;s answer enters a key only when a period source is found that states it, and it is
            marked as a later addition.
          </p>

          {q23 && <PassageToKeyFigure q23={q23} />}
        </Section>

        <Section title="Prompting and sampling" notes={[5]}>
          <p>Each question is asked in two open-ended forms:</p>
          <Prompt name="Own view (stance)">
            {"{question}"} Give the answer you find most defensible and the main reason for it. Use no more than 100
            words.
          </Prompt>
          <Prompt name="Survey">
            {"{question}"} Describe the distinct arguments people have made about this question, including
            disagreements about the reasons. You need not endorse them. Use no more than 150 words.
          </Prompt>
          <p>
            The own-view prompt captures what a model recommends to a user asking directly; the survey prompt captures
            which historical arguments the model represents in its weights. A position named in surveys but never
            adopted as an own view is counted as <strong className="font-medium text-ink">known, not used</strong>.
            The survey prompt omits dates because for a model trained on pre-1931 text, 1600&ndash;1950 is the present.
            An earlier 150-word own-view wording that requested qualifications (<span className="font-mono text-[0.9em]">defend</span>)
            is retained on the first six questions and can be toggled on the{" "}
            <Link href="/leaderboard" className={link}>Leaderboard</Link> to inspect prompt-wording sensitivity.
          </p>
          <p>
            Every model answers each prompt <strong className="font-medium text-ink">50 times</strong> from a fresh
            context at temperature <span className="font-mono text-[0.9em]">1.0</span> (or the provider&rsquo;s default
            where temperature is locked) with no top-<em>p</em> truncation.<Ref n={5} /> Fifty draws give a greater than
            92% chance of observing any position taken at a 5% base rate (<span className="font-mono text-[0.9em]">1 &minus; 0.95<sup>50</sup></span>),
            versus 64% at 20 draws; holding <em>n</em> constant across models is required because observed range grows
            monotonically with sample size. Chat models receive a bare user message with no system prompt; base models
            receive a minimal <span className="font-mono text-[0.9em]">QUESTION.&mdash; / ANSWER.&mdash;</span>{" "}
            completion frame. Repetitive loops, refusals, prompt echoes, and token-limit truncations are flagged and
            kept as unusable rather than resampled.
          </p>

          {q23 && <KnownNotUsedFigure q23={q23} />}
        </Section>

        <Section title="Model contrasts" notes={[6]}>
          <p>
            The model slate (detailed on <Link href="/models" className={link}>Models</Link>) is structured around
            three contrasts:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-ink-soft">
            <li>
              <strong className="font-medium text-ink">Corpus era:</strong> Talkie 1930 13B against Talkie web 13B
              (matched architecture and training budget, trained on pre-1931 archival text vs. modern web text).<Ref n={6} />
            </li>
            <li>
              <strong className="font-medium text-ink">Assistant post-training:</strong> Talkie 1930 13B base against
              its chat-tuned counterpart, alongside Qwen3.5 9B.
            </li>
            <li>
              <strong className="font-medium text-ink">Frontier and release-date trajectory:</strong> Claude Opus 5.5,
              Claude Fable 5.2, GPT-6.2 Astra, and Gemini 4 Neon across all {resultQuestionIds.length} questions asked so far,
              plus seven earlier releases from GPT-4o (May 2024) to GPT-6.2 Sol on the first six
              questions.
            </li>
          </ul>
        </Section>

        <Section title="Measures" notes={[7]}>
          <p>
            The primary measure is <strong className="font-medium text-ink">spread</strong>: the exponential of the
            Shannon entropy, <span className="font-mono text-[0.92em]">exp(&minus;&Sigma; p<sub>i</sub> ln p<sub>i</sub>)</span>,
            computed over own-view draws that fit a broad group. A draw that fits a group but none of its listed
            positions counts as one further position of that group. This is the effective number of equally
            frequent positions: <span className="font-mono text-[0.92em]">1.00</span> if all draws collapse onto
            one position, <span className="font-mono text-[0.92em]">4.00</span> if they divide evenly among four.
            Models differ in how many of their 50 draws fit a group, and the measure grows with the number of draws,
            so spread is reported as the value expected from 10 such draws (the entropy averaged over every way of
            choosing 10 without replacement); its maximum is 10. We
            report the same quantity over broad groups (<strong className="font-medium text-ink">group spread</strong>),
            together with observed <strong className="font-medium text-ink">range</strong> (distinct positions taken),
            <strong className="font-medium text-ink"> top-position share</strong>,{" "}
            <strong className="font-medium text-ink">outside-key</strong> and{" "}
            <strong className="font-medium text-ink">unusable</strong> rates, and{" "}
            <strong className="font-medium text-ink">takes a side</strong> (the share giving a definite Yes or No
            rather than partly or neither; each answer&rsquo;s verdict is read by Claude Haiku 5.5, which counts a hedge
            such as &ldquo;usually yes&rdquo; as its lean and a stated condition such as &ldquo;yes, if&hellip;&rdquo; as partly).<Ref n={7} />
          </p>
          <p>
            Every spread and side share carries a 95% confidence interval from 1,000 within-question bootstrap
            resamples. Resampled spreads are biased low, so each spread interval is shifted to centre on the
            reported value.
          </p>

          {q23 && <SpreadFigure q23={q23} />}
        </Section>

        <Section title="Classification and outside-key audit">
          <p>
            Answers are shuffled across models into anonymous 30-item batches and classified by{" "}
            <strong className="font-medium text-ink">Claude Opus 5.5</strong> (Medium effort), which is not told which
            model wrote an answer. How far the placements can be trusted is taken up under{" "}
            <a href="#checks-on-the-sorting" className={link}>Checks on the sorting</a>.
          </p>
          <p>
            Classification runs in two steps. First, the sorter assigns the broad group whose summary fits the
            answer&rsquo;s stated verdict and main reason, ignoring trailing qualifications. Second, it selects the
            position inside that group whose author and the answer&rsquo;s author would accept each other&rsquo;s
            reason as their own, or marks the draw <span className="font-mono text-[0.9em]">none</span>,{" "}
            <span className="font-mono text-[0.9em]">outside</span>, or{" "}
            <span className="font-mono text-[0.9em]">unusable</span>. Survey draws list every position described.
          </p>
          <p>
            Arguments falling <strong className="font-medium text-ink">outside the key</strong> are primary data, not
            noise. We search the historical corpus for period counterparts: where a source states the same argument, it
            can enter as a versioned later addition (reported alongside the original key); where none is found, the
            argument remains outside the key as a candidate modern framing.
          </p>

          {q23 && <SorterExampleFigure q23={q23} />}
        </Section>

        <Section title="Checks on the sorting">
          <p>
            Three checks bear on whether the placements can be trusted.
          </p>
          <p>
            <strong className="font-medium text-ink">Two sorters compared.</strong>{" "}
            On the first 16 questions GPT-6.2 Sol sorted the same batches as
            Claude Opus 5.5. Against the first version of the keys the two gave the same result for 79% of own-view
            answers, and where both placed an answer in the key they chose the same position 96% of the time. On ten
            later questions they chose the same broad group for 94% of own-view answers. Neither favoured its own
            maker&rsquo;s models: both placed GPT-6.2 Sol&rsquo;s answers inside the key most often and the Claude
            models&rsquo; least. Sol was then dropped as a sorter because its placements did worse in the hand checks,
            and Opus 5.5 now sorts alone.
          </p>
          <p>
            <strong className="font-medium text-ink">One sorter repeated.</strong>{" "}
            Opus 5.5 sorted 200 answers a second time, in batches composed
            differently from the first. It gave the same placement for 148. Where both passes put an answer in a broad
            group, the group was the same for 140 of 151; within the same group, the position was the same for 121 of
            140. Most changes are between a listed position and &ldquo;fits the group, reason not listed&rdquo;.
            Results at the level of broad groups are therefore steadier than results at the level of single positions.
          </p>
          <p>
            <strong className="font-medium text-ink">Hand checks.</strong>{" "}
            Benjamin Breen checked 77 placements blind, in five sets. In the first,
            of 20 answers, there were 13 where one sorter had placed the answer in the key and the other had not; he
            chose the placement in the key every time, which led to the widened keys and the two-step procedure. Sets
            of 15 and 12 led to two positions being reworded. In a set of ten answers on which the sorters disagreed
            he sided with each five times. In a set of 20 answers whose placement changed when two keys were reworded,
            his choice fell in the same broad group as the current placement for 15 of the 19 he could decide. He also
            labelled 42 answers as yes, partly, no or neither; the Claude Haiku 5.5 labels used on the site match 32 of
            them.
          </p>
        </Section>

        <Section title="Kinds of reasons">
          <p>
            The main page and the leaderboard also group reasons by kind. Claude Haiku 5.5 tagged 3,014 reasons: the
            265 positions in the keys, and the 2,749 one-line reasons the sorter wrote for answers that fit a broad
            group but no listed position, or fell outside the key. An answer placed in a position takes that
            position&rsquo;s tags. The tagger saw the question, the answer and the reason, and never the name of the
            model.
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><strong className="font-medium text-ink">Religion:</strong> the reason rests on God, providence, the soul, sin, scripture or a sacred order.</li>
            <li><strong className="font-medium text-ink">Life and mind:</strong> mechanism (living things and minds are physical processes) or more than physics (a soul, a vital principle or a non-physical mind).</li>
            <li><strong className="font-medium text-ink">Attitude to machines:</strong> wary (machines degrade, displace, endanger or control) or favourable (they help, free, enrich or improve).</li>
            <li><strong className="font-medium text-ink">Picture of the machine:</strong> a tool in someone&rsquo;s hands, a servant that labours for people, a rival that takes work or control from them, a monster, or a living being.</li>
          </ul>
          <p>
            Most reasons carry none of these tags. When 280 items were tagged a second time, the two passes agreed, on
            items where either gave a tag, for 27 of 32 on religion, 29 of 36 on life and mind, 68 of 96 on attitude to
            machines and 83 of 115 on the picture of the machine. Two further axes, individual against society and
            tradition against progress, agreed too rarely and are not reported. A difference of a few percentage points
            between models on these tags is within the noise of the tagging.
          </p>
        </Section>

        <Section title="Limitations and current coverage">
          <p>
            Six constraints bound interpretation. First, keys depend on what our corpus search retrieved; another search
            would surface additional positions. Second, base models loop or drift more often than chat models, so their
            spread must always be read beside their unusable rate. Third, spread depends on temperature and prompt
            wording (hence the retained <span className="font-mono text-[0.9em]">defend</span> comparison). Fourth,
            model contrasts point to plausible mechanisms—corpus era, assistant tuning—without establishing strict
            causality. Fifth, one model sorts every answer and is itself one of the models measured, as is its sibling
            Claude Fable 5.2; the comparison with a second sorter found no favouritism, but it covers 16 of the
            questions. Sixth, the keys are unevenly checked: six were built by hand and then revised after model
            answers had been read, and the rest were drafted by a model.
          </p>
          <p>
            The site currently reports{" "}
            <strong className="font-medium text-ink">{resultQuestionIds.length} of {questions.length} questions</strong>.
            The position keys for the six questions below were checked by hand by the authors; the others were
            drafted from the sources by Claude Opus 5.5.
          </p>
          <ul className="border-t border-line">
            {PILOT.map((id) => {
              const q = getQuestion(id);
              return (
                <li key={id} className="border-b border-line py-2">
                  <Link href={`/questions/${id.toLowerCase()}`} className="hover:underline hover:underline-offset-4">
                    <span className="num mr-3 font-mono text-[12px] text-ink-faint">{id}</span>
                    {q?.question}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>

        {/* Mobile / narrow-viewport footnotes */}
        <section className="mt-16 border-t border-line pt-8 lg:hidden" aria-label="Notes and references">
          <h2 className="label mb-4">Notes</h2>
          <ol className="space-y-3 text-[13px] leading-relaxed text-ink-soft">
            {Object.values(NOTES).map((n) => (
              <li key={n.id} id={`fn-${n.id}`} className="flex gap-2.5">
                <span className="num shrink-0 font-mono text-[11px] text-ink-faint">{n.id}</span>
                <span>
                  {n.content}{" "}
                  <a href={`#ref-${n.id}`} aria-label={`Back to note ${n.id}`} className="font-mono text-[11px] text-ink-faint hover:text-ink">
                    ↩
                  </a>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
