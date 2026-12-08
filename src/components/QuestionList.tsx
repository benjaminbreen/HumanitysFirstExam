import Link from "next/link";
import { Pie, PieLegend, pieSummary } from "@/components/Pie";
import { Chevron, summaryClass } from "@/components/Row";
import { Sides } from "@/components/Sides";
import { heldBackForQuestion, questionStats, questionsForTheme, sidesForQuestion, type Theme } from "@/lib/data";
import { resultModels, resultsFor, split, type QuestionResult } from "@/lib/results";

// One row per question, grouped under a heading row for each theme. On wide
// screens each model with answers gets a column holding a pie of its own-view
// answers; on narrow screens the pies sit in a strip under the question.
const cols =
  "grid grid-cols-[2.5rem_1fr_1rem] items-center gap-x-4 sm:grid-cols-[2.5rem_1fr_10rem_1rem] lg:grid-cols-[2.5rem_1fr_10.5rem_repeat(9,3.5rem)_1rem] lg:gap-x-0";
const ABBR: Record<string, string> = {
  "talkie-1930-13b-base": "1930", "talkie-1930-13b-chat": "chat", "talkie-web-13b-base": "Web",
  "claude-opus-5-5": "Opus", "claude-fable-5-2": "Fable", "gpt-6.2-sol": "Sol", "gpt-6.2-astra": "Astra", "gemini-4-neon": "Neon", "qwen3.5-9b-base": "Qwen", "qwen3.5-9b-chat": "chat",
};

function Sources({ id, r }: { id: string; r?: QuestionResult }) {
  const cls = "num block font-mono text-[11.5px] leading-normal text-ink-faint";
  if (r) {
    const c = (d: string) => r.positions.filter((p) => p.dir === d).length;
    return (
      <span className={cls}>
        <b className="font-medium text-ink">{r.positions.length} positions</b>
        <br />
        {(["yes", "partly", "no", "other"] as const).filter((d) => d === "yes" || d === "no" || c(d)).map((d) => `${c(d)} ${r.labels[d].toLowerCase()}`).join(" · ")}
      </span>
    );
  }
  const sides = sidesForQuestion(id);
  const k = (key: string) => sides.find((s) => s.key === key)?.stances.length ?? 0;
  const other = sides.filter((s) => s.key !== "yes" && s.key !== "no").reduce((a, s) => a + s.stances.length, 0);
  const held = heldBackForQuestion(id);
  const works = k("yes") + k("no") + other + held;
  if (!works) return <span className={cls} />;
  return (
    <span className={cls}>
      <b className="font-medium text-ink">{works} works</b>
      <br />
      {held && !sides.length ? "Hidden: key in progress" : <>{k("yes")} yes · {k("no")} no{other > 0 && ` · ${other} other`}{held > 0 && ` · ${held} held`}</>}
    </span>
  );
}

function PieCell({ r, m, small = false }: { r: QuestionResult; m: (typeof resultModels)[number]; small?: boolean }) {
  const s = split(r, m.id);
  if (!s.n) return <span title={`${m.name}: not asked yet`} className="font-mono text-[11px] text-ink-faint">{small ? "" : "–"}</span>;
  return (
    <span className="flex flex-col items-center gap-1">
      <Pie parts={s.parts} n={s.n} r={small ? 9 : 15} name={m.name} summary={pieSummary(s)} />
      <span className={`num font-mono whitespace-nowrap text-ink-faint ${small ? "text-[9.5px]" : "text-[10.5px]"}`}>
        {small ? ABBR[m.id] : <><b className="font-medium text-ink">{s.used}</b> of {s.of}</>}
      </span>
    </span>
  );
}

type Question = ReturnType<typeof questionsForTheme>[number];

// A question that models have answered gets a full row with its pies. One not yet asked gets a
// compact grey line, listed after the answered ones in its theme. Both open in place.
function QuestionRow({ q }: { q: Question }) {
  const s = questionStats(q);
  const r = resultsFor(q.id);
  return (
    <li className={r ? "border-b border-line last:border-b-0" : ""}>
      <details className="group">
        <summary className={`${cols} ${summaryClass} ${r ? "py-3.5" : "!py-1"}`}>
          <span className={`num self-start font-mono text-ink-faint ${r ? "pt-0.5 text-xs" : "pt-px text-[11px]"}`}>{q.id}</span>
          {r ? (
            <span className="lg:pr-6">
              <span className="block text-[1.05rem] leading-snug font-medium tracking-[-0.01em]">{q.question}</span>
              <span className="mt-3 grid max-w-[25rem] grid-cols-9 gap-x-1 lg:hidden">
                {resultModels.map((m) => <PieCell key={m.id} r={r} m={m} small />)}
              </span>
            </span>
          ) : (
            <span className="text-[13.5px] leading-snug text-ink-soft sm:col-span-2 lg:col-[2/-2] lg:pr-6">{q.question}</span>
          )}
          {r && <span className="hidden self-start sm:block"><Sources id={q.id} r={r} /></span>}
          {r && resultModels.map((m) => (
            <span key={m.id} className="hidden justify-center lg:flex"><PieCell r={r} m={m} /></span>
          ))}
          <Chevron />
        </summary>
        <div className="pt-2 pb-8 sm:ml-[calc(2.5rem+1rem)] lg:ml-10">
          <p className="mb-5 flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
            <span className={r ? "sm:hidden" : ""}><Sources id={q.id} r={r} /></span>
            <span className="text-ink-soft">{s.languages.join(", ")}</span>
            <Link href={`/questions/${q.slug}`} className="text-modern hover:underline hover:underline-offset-4">
              {r ? "Open question and model answers →" : "Open question →"}
            </Link>
          </p>
          <Sides sides={sidesForQuestion(q.id)} held={heldBackForQuestion(q.id)} compact />
        </div>
      </details>
    </li>
  );
}

export function QuestionList({ themes }: { themes: Theme[] }) {
  return (
    <div>
      {/* The legend and model names stay in view on wide screens. */}
      <div className="bg-bg lg:sticky lg:top-0 lg:z-10 lg:pt-3">
      <div className={`${cols} items-end`}>
        <PieLegend className="col-span-full mb-2 pb-1.5 lg:col-span-3" />
        {[...new Set(resultModels.map((m) => m.group))].map((g) => (
          <span key={g} style={{ gridColumn: `span ${resultModels.filter((m) => m.group === g).length}` }}
            className="label mx-2 mb-2 hidden border-b border-line pb-1.5 text-center text-[10.5px] text-ink-faint lg:block">{g}</span>
        ))}
        <span className="hidden lg:block" />
      </div>
      <div className={`${cols} items-end border-b border-rule pb-2.5`}>
        <span className="label">No.</span>
        <span className="label">Question</span>
        <span className="label hidden sm:block">Sources</span>
        {resultModels.map((m) => (
          <span key={m.id} title={m.note || m.name} className="hidden text-center font-mono text-[11.5px] leading-tight text-ink-soft lg:block">
            {m.head}
            <span className="block text-[10.5px] text-ink-faint">{m.sub}</span>
          </span>
        ))}
        <span />
      </div>
      </div>
      {themes.map((theme) => (
        <ol key={theme.slug} className="border-b border-rule last:border-b-0">
          <li className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line pt-7 pb-2.5">
            <Link href={`/themes/${theme.slug}`} className="theme-name text-[16px] hover:underline hover:underline-offset-4">
              {theme.name}
            </Link>
            <span className="text-[14px] text-ink-soft">{theme.question}</span>
          </li>
          {questionsForTheme(theme.slug).filter((q) => resultsFor(q.id)).map((q) => <QuestionRow key={q.id} q={q} />)}
          {questionsForTheme(theme.slug).some((q) => !resultsFor(q.id)) && (
            <li className="border-b border-line last:border-b-0">
              <span className={`${cols} pt-3 pb-1`}>
                <span />
                <span className="label text-[10.5px] text-ink-faint">Not yet asked</span>
              </span>
              <ol className="pb-2.5">
                {questionsForTheme(theme.slug).filter((q) => !resultsFor(q.id)).map((q) => <QuestionRow key={q.id} q={q} />)}
              </ol>
            </li>
          )}
        </ol>
      ))}
    </div>
  );
}
