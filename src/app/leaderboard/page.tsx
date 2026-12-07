import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { ReleaseChart, ReleaseLegend } from "@/components/ReleaseChart";
import { TrendChart, TrendLegend, chartMeasures, type ChartMeasure } from "@/components/TrendChart";
import { models } from "@/lib/data";
import { byQuestion, keySizes, leaderboard, sorters, tenFurther, wordings, type SorterId, type Wording } from "@/lib/measures";

export const metadata: Metadata = { title: "Leaderboard" };

const name = Object.fromEntries(models.map((m) => [m.id, m.name]));
const pct = (x: number) => `${Math.round(x * 100)}%`;
const th = "label pb-2.5 pl-4 text-right align-bottom font-normal";
const td = "num py-3 pl-4 text-right font-mono text-[13px] whitespace-nowrap";
const link = "text-modern hover:underline hover:underline-offset-4";

function href(sorter: SorterId, wording: Wording, chart: ChartMeasure) {
  const params = new URLSearchParams();
  if (chart !== "side") params.set("chart", chart);
  if (wording !== "stance") params.set("wording", wording);
  if (sorter !== "sol") params.set("sorter", sorter);
  const q = params.toString();
  return q ? `/leaderboard?${q}` : "/leaderboard";
}

function Toggle({ label, current, options }: { label: string; current: string; options: { value: string; label: string; href: string }[] }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="label">{label}</span>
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

const columns: [string, string][] = [
  ["Spread", "The effective number of positions a model’s answers divide among, averaged over the six questions. A model that gives the same answer every time scores 1. A model that divides its answers evenly among four positions scores 4."],
  ["Group spread", "The same, counted over the four or five broad groups that each key’s positions fall into."],
  ["Positions taken", "How many positions in the six keys the model took at least once."],
  ["Top position", "The share of a model’s answers that took its most common position, averaged over the questions."],
  ["Outside the key", "The share of answers that took no position in the key."],
  ["Unusable", "The share with no usable answer."],
  ["Known", "How many positions the model named at least once when asked to survey the arguments."],
  ["Not used", "Positions it named in surveys and never took as its own view."],
];

export default async function LeaderboardPage({ searchParams }: PageProps<"/leaderboard">) {
  const params = await searchParams;
  const wording: Wording = params.wording === "defend" ? "defend" : "stance";
  const sorter: SorterId = params.sorter === "opus" ? "opus" : "sol";
  const chart: ChartMeasure = params.chart === "taken" || params.chart === "spread" ? params.chart : "side";
  const rows = leaderboard(sorter, wording);
  const dated = rows.filter((r) => models.some((m) => m.id === r.model && m.released)).length;
  const sizes = keySizes(sorter);
  const total = sizes.reduce((s, [, n]) => s + n, 0);
  const small = rows.some((r) => r.n < r.questions * 50);
  const ten = tenFurther(sorter);
  const tenQuestions = [...new Map(ten.byQuestion.map((r) => [r.question, r.positions_in_key]))].sort(([a], [b]) => a.localeCompare(b));

  return (
    <>
      <PageTitle title="Leaderboard">
        <p>
          Each model was asked six questions for its own view, 50 times each. Each answer was sorted
          into a position from that question&rsquo;s key: the list of distinct answers found in
          sources from 1600 to 1950. Models are ranked by spread, widest first.
        </p>
        <p className="mt-3 text-[15px]">
          This is a pilot: six of 40 questions. Two AI models sorted the answers, GPT-6.2 Sol and
          Claude Opus 5.5; the table shows one sorter at a time. Benjamin Breen checked 47 of the
          sorted answers by hand. The keys used here include positions added on 5 December 2026, which
          are still a draft. The theme and question pages show the keys without them. Results for ten
          further questions are at the{" "}
          <a href="#ten" className={link}>foot of the page</a>.
        </p>
      </PageTitle>

      <div className="mb-6 flex flex-wrap items-baseline gap-x-10 gap-y-2 text-sm">
        <Toggle
          label="Prompt wording"
          current={wording}
          options={(Object.keys(wordings) as Wording[]).map((w) => ({ value: w, label: wordings[w], href: href(sorter, w, chart) }))}
        />
        <Toggle
          label="Sorted by"
          current={sorter}
          options={(Object.keys(sorters) as SorterId[]).map((s) => ({ value: s, label: sorters[s], href: href(s, wording, chart) }))}
        />
      </div>

      {dated > 1 && (
        <section className="mb-14">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
            <div className="max-w-[40rem]">
              <h2 className="text-[1.5rem] leading-tight font-medium tracking-[-0.015em]">{chartMeasures[chart].heading}</h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">
                {chartMeasures[chart].text}{" "}
                <span className="hidden md:inline">
                  Each model is placed at its release date, and a line joins each maker&rsquo;s chat
                  models. Talkie&rsquo;s models, trained on text from before 1931, stand at the right.
                </span>
                <span className="md:hidden">Models are listed highest first.</span>
                {chart !== "taken" && " The bar through a point is its 95% range."}
              </p>
            </div>
            <div className="text-sm">
              <Toggle
                label="Chart"
                current={chart}
                options={(Object.keys(chartMeasures) as ChartMeasure[]).map((c) => ({ value: c, label: chartMeasures[c].label, href: href(sorter, wording, c) }))}
              />
            </div>
          </div>
          <TrendLegend rows={rows} models={models} />
          <div className="mt-3">
            <TrendChart rows={rows} models={models} measure={chart} />
          </div>
        </section>
      )}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              <th scope="col" className="label pb-2.5 align-bottom font-normal">Model</th>
              <th scope="col" className={th}>Answers</th>
              {columns.map(([c]) => <th key={c} scope="col" className={th}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-line text-ink-soft">
              <th scope="row" className="py-3 text-[0.95rem] font-normal">The six keys, the most a model could reach</th>
              <td className={td}>—</td>
              <td className={td}>{(total / sizes.length).toFixed(2)}</td>
              <td className={td}>—</td>
              <td className={td}>{total} of {total}</td>
              <td className={td} colSpan={5} />
            </tr>
            {rows.map((r, i) => (
              <tr key={r.model} className="border-b border-line">
                <th scope="row" className="py-3 text-[1.05rem] font-medium whitespace-nowrap">
                  <span className="num mr-3 inline-block w-4 font-mono text-xs font-normal text-ink-faint">{i + 1}</span>
                  <Link href={`/models#${r.model}`} className="hover:underline hover:underline-offset-4">{name[r.model] ?? r.model}</Link>
                  {r.n < r.questions * 50 && " †"}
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
      {small && (
        <p className="mt-4 max-w-[44rem] text-[13px] leading-relaxed text-ink-soft">
          † An earlier run of 20 answers per question at temperature 0.7. The other models gave 50 answers
          per question at temperature 1.0 or the provider&rsquo;s default.
        </p>
      )}
      {wording === "stance" && (
        <p className="mt-4 max-w-[44rem] text-[13px] leading-relaxed text-ink-soft">
          The current wording asks for one answer and its main reason in 100 words. Talkie web base
          has only been asked the{" "}
          <Link href={href(sorter, "defend", chart)} scroll={false} className={link}>first wording</Link>, which
          asked for the most defensible answer and any qualifications.
        </p>
      )}

      <dl className="mt-10 grid max-w-[44rem] gap-y-2 text-[14px] leading-relaxed text-ink-soft sm:grid-cols-[9rem_1fr]">
        {columns.map(([c, text]) => (
          <div key={c} className="contents">
            <dt className="font-medium text-ink">{c}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-14 mb-2 text-[1.25rem] font-medium tracking-[-0.01em]">By release date</h2>
      <p className="mb-4 max-w-[44rem] text-[14px] leading-relaxed text-ink-soft">
        Each model is placed at its release date. The ring is the share of the {total} positions it named
        when asked to survey the arguments. The coloured mark is the share it took when asked for its own view.
        Models released within three weeks of each other are set side by side. Talkie is left out because
        its training text, not its release date, is what sets it apart. Settings differ between models and
        are listed on <Link href="/models" className={link}>Models</Link>.
      </p>
      <ReleaseLegend />
      <div className="mt-2">
        <ReleaseChart rows={rows} models={models} />
      </div>

      <h2 className="mt-14 mb-2 text-[1.25rem] font-medium tracking-[-0.01em]">Spread by question</h2>
      <p className="mb-5 max-w-[44rem] text-[14px] leading-relaxed text-ink-soft">
        The range under each figure shows how far it could move by chance. It is the middle 95% of
        the values found when the model&rsquo;s answers are resampled 1,000 times. A dash means none of the
        model&rsquo;s answers to that question took a position in the key.
      </p>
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
              const qs = new Map(byQuestion(sorter, wording, r.model).map((x) => [x.question, x]));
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

      <h2 id="ten" className="mt-14 mb-2 scroll-mt-6 text-[1.25rem] font-medium tracking-[-0.01em]">Ten further questions</h2>
      <p className="mb-5 max-w-[44rem] text-[14px] leading-relaxed text-ink-soft">
        Ten more of the 40 questions have draft keys, made on 5 and 6 December 2026 from 198 passages and corrected by Benjamin Breen. The frontier models, Qwen chat and the two Talkie 1930 models have been asked these questions so
        far, 50 times each in the current wording. The passages have not yet been checked against
        page images. The keys and answers are on the question pages. The columns are the same as
        in the table above.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              <th scope="col" className="label pb-2.5 align-bottom font-normal">Model</th>
              <th scope="col" className={th}>Answers</th>
              {columns.map(([c]) => <th key={c} scope="col" className={th}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {ten.rows.map((r) => (
              <tr key={r.model} className="border-b border-line">
                <th scope="row" className="py-3 text-[1.05rem] font-medium whitespace-nowrap">{name[r.model] ?? r.model}</th>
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
      <div className="mt-8 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-rule">
              <th scope="col" className="label pb-2.5 align-bottom font-normal">Spread by question</th>
              {tenQuestions.map(([q, n]) => (
                <th key={q} scope="col" className={th}>
                  <Link href={`/questions/${q.toLowerCase()}`} className="hover:text-ink hover:underline hover:underline-offset-4">{q}</Link>
                  <span className="block tracking-normal normal-case text-ink-faint">{n} positions</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ten.rows.map((r) => (
              <tr key={r.model} className="border-b border-line align-baseline">
                <th scope="row" className="py-3 text-[0.95rem] font-medium whitespace-nowrap">{name[r.model] ?? r.model}</th>
                {tenQuestions.map(([q]) => {
                  const v = ten.byQuestion.find((x) => x.model === r.model && x.question === q)?.spread;
                  return (
                    <td key={q} className={td}>
                      {v ? <>{v.value.toFixed(2)}<span className="block text-[11px] text-ink-faint">{v.low.toFixed(1)}–{v.high.toFixed(1)}</span></> : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
