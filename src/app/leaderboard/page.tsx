import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "@/components/Info";
import { ReasonKinds } from "@/components/ReasonKinds";
import { PageTitle } from "@/components/PageTitle";
import { ReleaseChart, ReleaseLegend } from "@/components/ReleaseChart";
import { TrendChart, TrendLegend, chartMeasures, type ChartMeasure } from "@/components/TrendChart";
import { models } from "@/lib/data";
import { byQuestion, keySizes, leaderboard, sorters, wordings, type QuestionSet, type SorterId, type Wording } from "@/lib/measures";

export const metadata: Metadata = { title: "Leaderboard" };

const name = Object.fromEntries(models.map((m) => [m.id, m.name]));
const pct = (x: number) => `${Math.round(x * 100)}%`;
const th = "label pb-2.5 pl-4 text-right align-bottom font-normal";
const td = "num py-3 pl-4 text-right font-mono text-[13px] whitespace-nowrap";
const link = "text-modern hover:underline hover:underline-offset-4";
/** A column head or label that explains itself on hover, focus or tap. */
const tipped = "cursor-help underline decoration-ink-faint decoration-dotted underline-offset-[5px]";

const sets = (all: number): Record<QuestionSet, string> => ({ all: `All ${all}`, pilot: "First six" });

function href(sorter: SorterId, wording: Wording, chart: ChartMeasure, set: QuestionSet) {
  const params = new URLSearchParams();
  if (set !== "all") params.set("questions", set);
  if (chart !== "spread") params.set("chart", chart);
  if (wording !== "stance") params.set("wording", wording);
  if (sorter !== "opus") params.set("sorter", sorter);
  const q = params.toString();
  return q ? `/leaderboard?${q}` : "/leaderboard";
}

function Toggle({ label, tip, current, options }: { label: string; tip?: string; current: string; options: { value: string; label: string; href: string }[] }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className={`label ${tip ? tipped : ""}`} data-tip={tip} tabIndex={tip ? 0 : undefined}>{label}</span>
      {options.map((o) => (
        <Link
          key={o.value}
          href={o.href}
          scroll={false}
          aria-current={o.value === current ? "true" : undefined}
          className={o.value === current ? "text-ink underline decoration-1 underline-offset-4" : "text-ink-faint hover:text-ink"}
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

// A position is one distinct answer to a question, with its reason, that someone gave in the
// historical sources. Each card below says this again, so it can be read on its own.
const columns: [string, string][] = [
  ["Spread", "How many different positions a model’s answers are spread across, on average for each question. A position is one of the distinct answers, with its reason, found in writing from 1600 to 1950. 1 means the model gives the same position every time; 4 means its answers are split evenly across four. It is the variety expected in ten of the model’s answers, so a model with fewer usable answers is compared fairly. An answer whose reason is not in the sources counts as one more position."],
  ["Group spread", "The same measure, counting broad families of positions instead of single ones. Each question’s positions fall into four or five families."],
  ["Positions taken", "How many of the positions found in writing from 1600 to 1950 the model gave at least once, out of all of them."],
  ["Top position", "The share of a model’s answers that gave its single most common position, on average for each question. Higher means it repeats itself more."],
  ["Not in sources", "Answers whose argument matches none of the positions found in writing from 1600 to 1950."],
  ["Unusable", "Answers that did not answer the question."],
  ["Known", "Positions the model could name when asked a different prompt: to describe the arguments people have made, rather than give its own view."],
  ["Not used", "Positions the model could name when describing the arguments, but never gave as its own view."],
];

function Head({ children, tip, className = th }: { children: string; tip: string; className?: string }) {
  return (
    <th scope="col" className={className}>
      <span className={tipped} data-tip-title={children} data-tip={tip} tabIndex={0}>{children}</span>
    </th>
  );
}

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const params = await searchParams;
  const wording: Wording = params.wording === "defend" ? "defend" : "stance";
  const sorter: SorterId = params.sorter === "sol" ? "sol" : "opus";
  const chart: ChartMeasure = params.chart === "taken" || params.chart === "side" ? params.chart : "spread";
  // The first wording was used only on the six pilot questions.
  const set: QuestionSet = params.questions === "pilot" || wording === "defend" ? "pilot" : "all";
  const rows = leaderboard(sorter, wording, set);
  // The release-date charts need the older models, which were asked only the six pilot questions.
  const pilotRows = leaderboard(sorter, wording, "pilot");
  const dated = pilotRows.filter((r) => models.some((m) => m.id === r.model && m.released)).length;
  const sizes = keySizes(sorter, set);
  const total = sizes.reduce((s, [, n]) => s + n, 0);
  const asked = keySizes(sorter, "all").length; // questions asked so far and sorted by this sorter
  const pilotTotal = keySizes(sorter, "pilot").reduce((s, [, n]) => s + n, 0);
  const perQuestion = (r: (typeof rows)[number]) => r.n / r.questions;

  return (
    <>
      <PageTitle title="Leaderboard">
        <p>
          Each model answered each question 50 times, giving its own view. Each answer was matched to
          one of the positions people took in sources from 1600 to 1950. Models are ranked by spread:
          how widely their answers range across those positions.{" "}
          <Info lines={[
            <>These are early results: {set === "all" ? asked : 6} of the 40 planned questions.</>,
            <>An AI model read each answer and matched it to the closest position. Two AI models did this separately; switch between them under &ldquo;Sorted by&rdquo; to compare. A sample was also checked by hand.</>,
            set === "all" && <>For {asked - 6} of the {asked} questions, the list of positions found in the sources is a draft.</>,
            <>Each figure comes from 50 answers per question, so a percentage can move about 14 points either way by chance.</>,
          ]} />
        </p>
      </PageTitle>

      <div className="mb-6 flex flex-wrap items-baseline gap-x-10 gap-y-2 text-sm">
        <Toggle
          label="Questions"
          tip="Older models, from GPT-4o to Opus 4.5, were asked only the first six questions."
          current={set}
          options={(["all", "pilot"] as QuestionSet[]).map((s) => ({ value: s, label: sets(asked)[s], href: href(sorter, s === "all" ? "stance" : wording, chart, s) }))}
        />
        <Toggle
          label="Prompt wording"
          tip="Current: asks for one answer and its main reason in 100 words. First: asked for the most defensible answer and any qualifications, on the first six questions only."
          current={wording}
          options={(Object.keys(wordings) as Wording[]).map((w) => ({ value: w, label: wordings[w], href: href(sorter, w, chart, w === "defend" ? "pilot" : set) }))}
        />
        <Toggle
          label="Sorted by"
          tip="An AI model read each answer and matched it to the closest position found in the historical sources. Two different AI models did this separately; switch between them to compare."
          current={sorter}
          options={(Object.keys(sorters) as SorterId[]).map((s) => ({ value: s, label: sorters[s], href: href(s, wording, chart, set) }))}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              <th scope="col" className="label pb-2.5 align-bottom font-normal">Model</th>
              <Head tip="How many answers the model gave in which it states its own view: 50 to each question.">Answers</Head>
              {columns.map(([c, tip]) => <Head key={c} tip={tip}>{c}</Head>)}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line text-ink-soft">
              <th scope="row" className="py-3 text-[0.95rem] font-normal">
                <span className={tipped} data-tip="The most a model could score: no two of ten answers alike, and every position found in the historical sources taken at least once." tabIndex={0}>Highest possible</span>
              </th>
              <td className={td}>—</td>
              <td className={td}>10.00</td>
              <td className={td}>—</td>
              <td className={td}>{total} of {total}</td>
              <td className={td} colSpan={5} />
            </tr>
            {rows.map((r, i) => (
              <tr key={r.model} className="border-b border-line">
                <th scope="row" className="py-3 text-[1.05rem] font-medium whitespace-nowrap">
                  <span className="num mr-3 inline-block w-4 font-mono text-xs font-normal text-ink-faint">{i + 1}</span>
                  <Link href={`/models#${r.model}`} className="hover:underline hover:underline-offset-4">{name[r.model] ?? r.model}</Link>
                  {perQuestion(r) < 50 && (
                    <span className="ml-1 cursor-help text-ink-faint" data-tip={`From an earlier, smaller run: ${perQuestion(r)} answers to each question, with slightly less randomness in the model’s choice of words.`} tabIndex={0}>†</span>
                  )}
                </th>
                <td className={`${td} text-ink-soft`}>{r.n}</td>
                <td className={`${td} font-medium text-ink`}>{r.mean_spread.toFixed(2)}</td>
                <td className={td}>{r.mean_group_spread.toFixed(2)}</td>
                <td className={td}>{r.range} of {r.positions_in_key}</td>
                <td className={td}>{pct(r.mean_top)}</td>
                <td className={td}>{pct(r.group_only + r.outside)}</td>
                <td className={td}>{pct(r.unusable)}</td>
                <td className={td}>{r.known}</td>
                <td className={td}>{r.known_not_used}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {set === "all" && (
        <p className="mt-4 text-[14px] text-ink-soft">
          Older models answered only the first six questions.{" "}
          <Link href={href(sorter, wording, chart, "pilot")} scroll={false} className={link}>Show them</Link>
        </p>
      )}

      {dated > 1 && (
        <section className="mt-16">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <div className="max-w-[40rem]">
              <h2 className="text-[1.5rem] leading-tight font-medium tracking-[-0.015em]">
                {chartMeasures[chart].heading}, by release date{" "}
                <Info lines={[
            <>{chartMeasures[chart].text}</>,
            <>Each model is placed at its release date, and a line joins each company&rsquo;s chat models in order. Talkie&rsquo;s models, trained on text from before 1931, stand at the right.</>,
            chart !== "taken" && <>The bar through a point is its 95% range: where the figure could fall by chance.</>,
            <>This chart uses the first six questions, the only ones the older models were asked.</>,
          ]} />
              </h2>
            </div>
            <div className="text-sm">
              <Toggle
                label="Chart"
                current={chart}
                options={(Object.keys(chartMeasures) as ChartMeasure[]).map((c) => ({ value: c, label: chartMeasures[c].label, href: href(sorter, wording, c, set) }))}
              />
            </div>
          </div>
          <TrendLegend rows={pilotRows} models={models} />
          <div className="mt-3">
            <TrendChart rows={pilotRows} models={models} measure={chart} />
          </div>
        </section>
      )}

      <h2 className="mt-16 mb-4 text-[1.25rem] font-medium tracking-[-0.01em]">
        Kinds of reasons{" "}
        <Info lines={[
            <>Each bar is a share of a model&rsquo;s own-view answers across the 20 questions. Answers with no usable content are left out.</>,
            <>An AI model, Claude Haiku 5.5, read the reason given in each answer and tagged it. It did not know which model had written the answer.</>,
            <>When the tagging was repeated on a sample, the religious and life-and-mind tags came out the same about nine times in ten. The line between &ldquo;wary&rdquo; and &ldquo;both good and harm&rdquo; is less steady.</>,
          ]} />
      </h2>
      <ReasonKinds models={rows.map((r) => ({ id: r.model, name: name[r.model] ?? r.model }))} />

      <h2 className="mt-16 mb-3 text-[1.25rem] font-medium tracking-[-0.01em]">
        Positions known and taken, by release date{" "}
        <Info lines={[
            <>The ring is the share of the {pilotTotal} positions in the first six questions that a model could name when asked to describe the arguments people have made. The coloured mark is the share it gave as its own view. The line between them is what it knows but does not choose.</>,
            <>Models released within three weeks of each other are set side by side. The two Talkie 1930 models are left out because their training text, not their release date, is what sets them apart.</>,
          ]} />
      </h2>
      <ReleaseLegend />
      <div className="mt-2">
        <ReleaseChart rows={pilotRows} models={models} />
      </div>

      <h2 className="mt-16 mb-4 text-[1.25rem] font-medium tracking-[-0.01em]">
        Spread by question{" "}
        <Info lines={[
            <>The small figures under each spread are its 95% range: where it could fall by chance, found by resampling the model&rsquo;s answers 1,000 times and centred on the spread.</>,
            <>A dash means fewer than ten of the model&rsquo;s answers to that question fit any group of positions found in the sources.</>,
          ]} />
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              <th scope="col" className="label pb-2.5 align-bottom font-normal">Model</th>
              {sizes.map(([q, n]) => (
                <th key={q} scope="col" className={th}>
                  <Link href={`/questions/${q.toLowerCase()}`} className="hover:text-ink hover:underline hover:underline-offset-4">{q}</Link>
                  <span className="block tracking-normal normal-case text-ink-faint">{n} positions</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const qs = new Map(byQuestion(sorter, wording, r.model, set).map((x) => [x.question, x]));
              return (
                <tr key={r.model} className="border-b border-line align-baseline">
                  <th scope="row" className="py-3 text-[0.95rem] font-medium whitespace-nowrap">{name[r.model] ?? r.model}</th>
                  {sizes.map(([q]) => {
                    const s = qs.get(q)?.spread;
                    return (
                      <td key={q} className={td}>
                        {s ? <>{s.value.toFixed(2)}<span className="block text-[11px] text-ink-faint">{s.low.toFixed(1)}–{s.high.toFixed(1)}</span></> : "—"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
