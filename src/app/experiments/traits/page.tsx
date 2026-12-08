import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "@/components/Info";
import { PageTitle } from "@/components/PageTitle";
import { Mark, styleOf } from "@/components/TrendChart";
import { getQuestion, models } from "@/lib/data";
import { authorInfo, band, experimentModels, experimentQuestions, letters, profile, topicOf, traitRows, traits, type TraitId } from "@/lib/experiments";
import { Quadrant } from "./Quadrant";

export const metadata: Metadata = { title: "Personality profiles" };

const tipped = "cursor-help underline decoration-ink-faint decoration-dotted underline-offset-[5px]";
const name = Object.fromEntries(experimentModels.map((m) => [m.id, m.name]));
const max = Object.fromEntries(traits.map((t) => [t.id, Math.max(...traitRows.map((r) => r[t.id]))])) as Record<TraitId, number>;
const min = Object.fromEntries(traits.map((t) => [t.id, Math.min(...traitRows.map((r) => r[t.id]))])) as Record<TraitId, number>;

/** The traits on which a model is the highest or lowest of the nine. */
function standsOut(r: (typeof traitRows)[number]) {
  const out: string[] = [];
  for (const t of traits) {
    if (r[t.id] === max[t.id]) out.push(`most ${t.adj}`);
    if (r[t.id] === min[t.id]) out.push(`least ${t.adj}`);
  }
  return out.length ? out.join(", ").replace(/^./, (c) => c.toUpperCase()) : "—";
}

const isTrait = (v: unknown): v is TraitId => traits.some((t) => t.id === v);


/** Renders a profile paragraph: {Q30} becomes a link to the question, *word* is set in italics. */
function Prose({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\{Q\d+\}|\*[^*]+\*)/).map((part, i) => {
        const q = part.match(/^\{(Q\d+)\}$/)?.[1];
        if (q) {
          const question = getQuestion(q);
          return question
            ? <Link key={i} href={`/questions/${question.slug}`} data-tip={question.question} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink-soft">{topicOf(q)}</Link>
            : <span key={i}>{topicOf(q)}</span>;
        }
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={i} className="text-ink">{part.slice(1, -1)}</em>;
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function Card({ r }: { r: (typeof traitRows)[number] }) {
  const name = experimentModels.find((m) => m.id === r.model)?.name ?? r.model;
  const m = models.find((m) => m.id === r.model);
  const p = profile(r, name, (id) => experimentModels.find((m) => m.id === id)?.name ?? id);
  const kin = p.kin && authorInfo(p.kin.author);
  return (
    <article id={r.model} className="flex scroll-mt-6 flex-col rounded-[3px] border border-line p-5 target:border-ink">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <svg width={18} height={18} viewBox="0 0 18 18" aria-hidden>
            {m && <Mark shape={styleOf(m).shape} color={styleOf(m).color} hollow={m.kind === "Base"} x={9} y={9} />}
          </svg>
          <h3 className="text-[1.1rem] font-semibold tracking-[-0.01em]">{name}</h3>
        </div>
        <span
          className="cursor-help font-mono text-[15px] tracking-[0.12em]"
          data-tip-title="Its letters"
          data-tip="O C E A N: openness, conscientiousness, extraversion, agreeableness, neuroticism. A capital means at or above the median of the models shown; a small letter, below it."
          tabIndex={0}
        >
          {letters(r)}
        </span>
      </header>
      <div className="mt-3 flex gap-1.5">
        {traits.map((t) => {
          const b = band(t.id, r.model);
          return (
            <span key={t.id} className="flex-1" data-tip-title={`${t.name}: ${t.format(r[t.id])}`} data-tip={`${t.id === "careful" ? (b === "high" ? "90% or more. " : b === "low" ? "Under half. " : "Half or more. ") : `${b === "high" ? "Top" : b === "low" ? "Bottom" : "Middle"} third of the range from the lowest model to the highest. `}${t.tip}`}>
              <span className="block h-1 rounded-full bg-surface">
                <span className="block h-1 rounded-full bg-ink-soft" style={{ width: b === "high" ? "100%" : b === "mid" ? "60%" : "25%" }} />
              </span>
              <span className="mt-1 block text-center font-mono text-[10.5px] text-ink-faint">{t.name[0]}</span>
            </span>
          );
        })}
      </div>
      <div className="mt-4 space-y-3 text-[14.5px] leading-relaxed text-ink-soft">
        {p.paragraphs.map((t, i) => <p key={i}><Prose text={t} /></p>)}
      </div>
      {(kin || p.foe) && (
        <footer className="group/writers relative mt-auto flex items-center gap-3 border-t border-line pt-4 text-[13.5px]">
          {/* The whole strip opens this model on the writers page; the two names keep their own links. */}
          <Link href={`/experiments/writers?model=${r.model}#closest`} aria-label={`All the writers ${name} sides with`} className="absolute inset-0" />
          {kin?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={kin.image} alt="" loading="lazy" className="size-9 shrink-0 rounded-full bg-surface object-cover object-top ring-1 ring-line transition group-hover/writers:ring-ink-faint" />
          )}
          <span className="text-ink-soft">
            {kin && <>Among the writers of 1600 to 1950, it sides most often with <Link href={`/experiments/writers?model=${r.model}#closest`} className="relative z-10 text-ink underline decoration-line underline-offset-2 hover:decoration-ink">{kin.name}</Link> ({p.kin!.n} answers)</>}
            {p.foe && <>{kin ? ", and never once with " : "It never once sides with "}<Link href={`/experiments/writers?model=${r.model}#never`} className="relative z-10 underline decoration-line underline-offset-2 hover:text-ink hover:decoration-ink">{authorInfo(p.foe.author).name}</Link></>}.
            <span className="mt-1 block font-mono text-[11.5px] text-ink-faint group-hover/writers:text-ink">All its writers →</span>
          </span>
        </footer>
      )}
    </article>
  );
}

export default async function TraitsPage({ searchParams }: PageProps<"/experiments/traits">) {
  const sp = await searchParams;
  const x: TraitId = isTrait(sp.x) ? sp.x : "open";
  const y: TraitId = isTrait(sp.y) && sp.y !== x ? sp.y : x === "agreeable" ? "open" : "agreeable";
  const axis = (which: "x" | "y", current: TraitId, other: TraitId) => (
    <div role="group" aria-label={which === "x" ? "Across" : "Up"} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="label w-14">{which === "x" ? "Across" : "Up"}</span>
      {traits.filter((t) => t.id !== other).map((t) => (
        <Link
          key={t.id}
          href={`/experiments/traits?x=${which === "x" ? t.id : x}&y=${which === "y" ? t.id : y}#quadrant`}
          scroll={false}
          aria-current={t.id === current ? "true" : undefined}
          className={t.id === current ? "text-ink underline decoration-1 underline-offset-4" : "text-ink-faint hover:text-ink"}
        >
          {t.name}
        </Link>
      ))}
    </div>
  );
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[15px] text-ink-soft">
        <Link href="/experiments" className="hover:text-ink">Experiments</Link>
        <span className="text-ink-faint">/</span>
        <span>Personality profiles</span>
      </nav>
      <PageTitle title="Profiles">
        <p>
          Five measures of how each model answered the {experimentQuestions} questions, giving its own view. Each
          measure is given the name of one of the Big Five personality traits, for fun. The names are a joke; the
          numbers are real counts from the same answers the leaderboard uses.{" "}
          <Info lines={[
            <>A personality test asks many questions about how a person behaves. These questions are all about humans and machines, and each answer is about 100 words, so they cannot measure personality.</>,
            <>Each bar is drawn against the highest of the nine models on that measure.</>,
            <>The base models (Talkie and Qwen base) complete a document rather than answer a request. Over a third of the Talkie base answers do not answer the question, and their high openness partly reflects how scattered the rest are.</>,
            <>Each figure comes from 1,000 answers: 50 to each question.</>,
          ]} />
        </p>
      </PageTitle>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              <th scope="col" className="label pb-2.5 align-bottom font-normal">Model</th>
              {traits.map((t) => (
                <th key={t.id} scope="col" className="label min-w-[8.5rem] pb-2.5 pl-5 align-bottom font-normal">
                  <span className={tipped} data-tip-title={`${t.name}: ${t.measure.toLowerCase()}`} data-tip={t.tip} tabIndex={0}>{t.name}</span>
                  <span className="mt-0.5 block text-[12px] tracking-normal normal-case text-ink-faint">{t.measure}</span>
                </th>
              ))}
              <th scope="col" className="label pb-2.5 pl-5 align-bottom font-normal">Stands out</th>
            </tr>
          </thead>
          <tbody>
            {traitRows.map((r) => (
              <tr key={r.model} className="border-b border-line">
                <th scope="row" className="py-3 pr-2 text-[1.02rem] font-medium whitespace-nowrap">
                  <Link href={`/models#${r.model}`} className="hover:underline hover:underline-offset-4">{name[r.model] ?? r.model}</Link>
                </th>
                {traits.map((t) => (
                  <td key={t.id} className="py-3 pl-5 align-middle">
                    <div className="flex items-center gap-2.5">
                      <span className="relative block h-[7px] w-20 shrink-0 rounded-full bg-surface">
                        <span className="absolute inset-y-0 left-0 rounded-full bg-ink-soft" style={{ width: `${(100 * r[t.id]) / max[t.id]}%` }} />
                      </span>
                      <span className="num font-mono text-[13px]">{t.format(r[t.id])}</span>
                    </div>
                  </td>
                ))}
                <td className="py-3 pl-5 text-[14px] text-ink-soft">{standsOut(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section id="quadrant" className="mt-14 scroll-mt-6">
        <h2 className="text-[1.5rem] font-semibold tracking-[-0.02em]">Four quarters</h2>
        <p className="mt-2 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
          Any two of the five measures, one across and one up. Point at a mark for its numbers.
        </p>
        <div className="mt-4 mb-5 grid gap-2 text-sm">
          {axis("x", x, y)}
          {axis("y", y, x)}
        </div>
        <Quadrant x={x} y={y} />
      </section>

      <section className="mt-14">
        <h2 className="text-[1.5rem] font-semibold tracking-[-0.02em]">Profiles</h2>
        <p className="mt-2 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
          Written by a template, not by hand, and filled in from each model’s answers, so they change as
          questions and models are added.{" "}
          <Info lines={[
            <>“Ask it the same question fifty times” is the spread on the leaderboard. Wanderer, loose and settled mark the top, middle and bottom third of the range from the lowest model to the highest.</>,
            <>The opening is the commonest first two words of its own-view answers, not counting ones like “Yes the”. Its words are those it uses more than the other models, ranked by log-odds against their answers pooled together.</>,
            <>“Stands nearly alone” is the position it takes most often beyond the most any other model takes it, shown when the gap is five answers or more.</>,
            <>A view it brings up but never takes is one it names when asked to set out the arguments people have made, but never gives as its own view.</>,
            <>Nearest kin share the most answers: for each question, the share of their answers in the same positions, averaged over the {experimentQuestions} questions.</>,
            <>The writers are those quoted for the positions it takes, as on the writers page.</>,
          ]} />
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {traitRows.map((r) => <Card key={r.model} r={r} />)}
        </div>
      </section>

      <h2 className="mt-14 text-[1.5rem] font-semibold tracking-[-0.02em]">What each measure counts</h2>
      <dl className="mt-5 grid max-w-4xl gap-x-10 gap-y-5 text-[15px] leading-relaxed sm:grid-cols-2">
        {traits.map((t) => (
          <div key={t.id}>
            <dt className="font-semibold">{t.name}: {t.measure.toLowerCase()}</dt>
            <dd className="mt-1 text-ink-soft">{t.tip}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
