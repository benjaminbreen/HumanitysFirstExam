import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "@/components/Info";
import { PageTitle } from "@/components/PageTitle";
import { experimentModels, experimentQuestions, traitRows, traits, type TraitId } from "@/lib/experiments";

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

export default function TraitsPage() {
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

      <dl className="mt-10 grid max-w-4xl gap-x-10 gap-y-5 text-[15px] leading-relaxed sm:grid-cols-2">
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
