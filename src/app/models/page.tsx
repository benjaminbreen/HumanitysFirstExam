import type { Metadata } from "next";
import Link from "next/link";
import { ModelPositions, ModelPositionsLegend, positionCounts } from "@/components/ModelPositions";
import { PageTitle } from "@/components/PageTitle";
import { styleOf } from "@/components/TrendChart";
import { models } from "@/lib/data";
import { traitRows } from "@/lib/experiments";
import { resultQuestionIds } from "@/lib/results";

export const metadata: Metadata = { title: "Models" };

/** Models with a card on the personality profiles page. */
const profiled = new Set(traitRows.map((r) => r.model));

export default function ModelsPage() {
  return (
    <>
      <PageTitle title="Models">
        <p>
          The models below were chosen by the{" "}
          <Link href="/about" className="text-modern hover:underline hover:underline-offset-4">authors</Link> to answer{" "}
          <Link href="/results" className="text-modern hover:underline hover:underline-offset-4">{`${resultQuestionIds.length} questions`}</Link>{" "}
          about humans and machines. A base model continues a text, so it is given the opening of one
          that the answer would follow (a completion frame). A chat model is given the question as a
          plain user message. Each prompt is asked 50 times, each from a fresh start, at temperature
          1.0 or the provider&rsquo;s default. The last column gives each model&rsquo;s settings.
          Results are on the{" "}
          <Link href="/leaderboard" className="text-modern hover:underline hover:underline-offset-4">leaderboard</Link>.
        </p>
        <p className="mt-3">
          The grid beside each model shows which positions it took when asked for its own view. Each
          {` row is one of the ${resultQuestionIds.length} questions, and each square is one position in that question’s `}
          position key (the list of distinct answers, each with its reason, found in sources from 1600
          to 1950), in the same order for every model. Hover over a square to see the position and how
          often the model took it. Older models, from GPT-4o to GPT-6.2 Sol, are compared on the first
          six questions only and have no grid.
        </p>
      </PageTitle>
      <ModelPositionsLegend />
      <table className="mt-4 w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-rule">
            <th scope="col" className="label pr-6 pb-3 font-normal">Model</th>
            <th scope="col" className="label hidden pr-6 pb-3 font-normal sm:table-cell">Positions taken</th>
            <th scope="col" className="label pr-6 pb-3 font-normal">Kind</th>
            <th scope="col" className="label hidden pr-6 pb-3 font-normal sm:table-cell">Trained on</th>
            <th scope="col" className="label hidden pr-6 pb-3 font-normal md:table-cell">Asked with</th>
            <th scope="col" className="label pb-3 font-normal">Settings</th>
          </tr>
        </thead>
        <tbody>
          {models.map((m) => {
            const counts = positionCounts(m.id);
            const grid = counts && (
              <>
                <ModelPositions model={m.id} name={m.name} color={styleOf(m).color} />
                <div className="num mt-1.5 font-mono text-[11px] whitespace-nowrap text-ink-faint">
                  <b className="font-medium text-ink">{counts.given}</b> of {counts.inKey}, {counts.often} often
                </div>
              </>
            );
            return (
            <tr key={m.id} id={m.id} className="scroll-mt-6 border-b border-line align-top target:bg-surface">
              <td className="py-3.5 pr-6">
                <div className="text-[1.05rem] font-medium">{m.name}</div>
                <div className="text-[0.95rem] text-ink-soft">{m.maker}</div>
                {m.note && <div className="mt-1 max-w-md text-[13.5px] leading-snug text-ink-faint">{m.note}</div>}
                {profiled.has(m.id) && (
                  <Link href={`/experiments/traits#${m.id}`} className="mt-1.5 inline-block text-[13.5px] text-modern hover:underline hover:underline-offset-4">
                    Personality profile
                  </Link>
                )}
                {grid && <div className="mt-3 sm:hidden">{grid}</div>}
              </td>
              <td className="hidden min-w-[15.5rem] py-3.5 pr-6 sm:table-cell">{grid ?? <span className="text-ink-faint">—</span>}</td>
              <td className="py-3.5 pr-6 text-[0.95rem] text-ink-soft">{m.kind}</td>
              <td className="hidden py-3.5 pr-6 text-[0.95rem] text-ink-soft sm:table-cell">{m.training}</td>
              <td className="hidden py-3.5 pr-6 text-[0.95rem] text-ink-soft md:table-cell">{m.asked}</td>
              <td className="max-w-xs py-3.5 text-[0.95rem] leading-snug text-ink-soft">{m.run}</td>
            </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-6 max-w-2xl text-[13px] leading-relaxed text-ink-soft">
        More models may be added with the same prompts and settings.
      </p>
    </>
  );
}
