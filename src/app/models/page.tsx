import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { models } from "@/lib/data";

export const metadata: Metadata = { title: "Models" };

export default function ModelsPage() {
  return (
    <>
      <PageTitle title="Models">
        <p>
          These models answer the questions. A base model continues a text, so it is given the opening
          of one that the answer would follow (a completion frame). A chat model is given the question
          as a plain user message. Each prompt is asked 50 times, each from a fresh start, at
          temperature 1.0 or the provider&rsquo;s default. The last column says what has been run so
          far in the six-question pilot. Results are on the{" "}
          <Link href="/leaderboard" className="text-modern hover:underline hover:underline-offset-4">leaderboard</Link>.
        </p>
      </PageTitle>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-rule">
            <th scope="col" className="label pr-6 pb-3 font-normal">Model</th>
            <th scope="col" className="label pr-6 pb-3 font-normal">Kind</th>
            <th scope="col" className="label hidden pr-6 pb-3 font-normal sm:table-cell">Trained on</th>
            <th scope="col" className="label hidden pr-6 pb-3 font-normal md:table-cell">Asked with</th>
            <th scope="col" className="label pb-3 font-normal">Pilot run</th>
          </tr>
        </thead>
        <tbody>
          {models.map((m) => (
            <tr key={m.id} id={m.id} className="scroll-mt-6 border-b border-line align-baseline target:bg-surface">
              <td className="py-3.5 pr-6">
                <div className="text-[1.05rem] font-medium">{m.name}</div>
                <div className="text-[0.95rem] text-ink-soft">{m.maker}</div>
                {m.note && <div className="mt-1 max-w-md text-[13.5px] leading-snug text-ink-faint">{m.note}</div>}
              </td>
              <td className="py-3.5 pr-6 text-[0.95rem] text-ink-soft">{m.kind}</td>
              <td className="hidden py-3.5 pr-6 text-[0.95rem] text-ink-soft sm:table-cell">{m.training}</td>
              <td className="hidden py-3.5 pr-6 text-[0.95rem] text-ink-soft md:table-cell">{m.asked}</td>
              <td className="max-w-xs py-3.5 text-[0.95rem] leading-snug text-ink-soft">{m.run}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-6 max-w-2xl text-[13px] leading-relaxed text-ink-soft">
        More models may be added with the same prompts and settings.
      </p>
    </>
  );
}
