import Link from "next/link";
import { Pie, PieLegend, pieSummary } from "@/components/Pie";
import { questionsForTheme, type Theme } from "@/lib/data";
import { resultModels, resultsFor, split, type QuestionResult } from "@/lib/results";

// Two models side by side on every question asked so far: a pie of each model's own-view answers
// and an arrow for the shift between them. The first use is Talkie 1930 base against Talkie web
// base: the same model trained on text from before 1931 and on text from the modern web.
//
// Lean is yes minus no, as a share of the answers that say yes, partly or no, from -100 (all no) to
// +100 (all yes). The shift is the second model's lean minus the first's. It is drawn in colour
// only when it is more than twice its standard error, so chance differences stay grey.
const A = "talkie-1930-13b-base";
const B = "talkie-web-13b-base";
const W = 150; // width of the arrow's axis in px
const cols = "grid grid-cols-[2.5rem_1fr] items-center gap-x-4 sm:grid-cols-[2.5rem_1fr_4.5rem_4.5rem_15rem]";

function lean(q: QuestionResult, m: string) {
  const { parts } = split(q, m);
  const n = parts.yes + parts.partly + parts.no;
  if (n < 10) return null;
  const y = parts.yes / n, o = parts.no / n;
  return { value: 100 * (y - o), se: 100 * Math.sqrt((y + o - (y - o) ** 2) / n) };
}

function Shift({ q }: { q: QuestionResult }) {
  const a = lean(q, A), b = lean(q, B);
  if (!a || !b) return <span className="font-mono text-[11.5px] text-ink-faint">Too few answers take a side</span>;
  const d = b.value - a.value;
  const clear = Math.abs(d) > 2 * Math.hypot(a.se, b.se);
  const colour = !clear ? "var(--ink-faint)" : d > 0 ? "var(--ans-yes)" : "var(--ans-no)";
  const x = (v: number) => 6 + ((v + 100) / 200) * (W - 12);
  const x0 = x(a.value), x1 = x(b.value), dir = Math.sign(x1 - x0) || 1;
  const side = (d > 0 ? q.labels.yes : q.labels.no).toLowerCase();
  const text = clear ? `${Math.abs(Math.round(d))} points toward ${side}` : "No clear shift";
  return (
    <span className="block">
      <svg width={W} height={18} viewBox={`0 0 ${W} 18`} role="img" className="block overflow-visible"
        aria-label={`Talkie 1930 base ${Math.round(a.value)}, Talkie web base ${Math.round(b.value)}, on a scale from -100 (all ${q.labels.no.toLowerCase()}) to 100 (all ${q.labels.yes.toLowerCase()})`}>
        <line x1={6} x2={W - 6} y1={9} y2={9} stroke="var(--line)" />
        <line x1={W / 2} x2={W / 2} y1={4} y2={14} stroke="var(--line)" />
        <line x1={x0} x2={x1 - dir * 4} y1={9} y2={9} stroke={colour} strokeWidth={clear ? 2 : 1.5} />
        <circle cx={x0} cy={9} r={2.5} fill="var(--bg)" stroke={colour} strokeWidth={1.5} />
        <path d={`M${x1} 9l${-dir * 6} -4v8z`} fill={colour} />
      </svg>
      <span className={`num mt-1 block font-mono text-[11.5px] ${clear ? "text-ink" : "text-ink-faint"}`}>{text}</span>
    </span>
  );
}

function PieCell({ q, m }: { q: QuestionResult; m: string }) {
  const s = split(q, m);
  const model = resultModels.find((x) => x.id === m)!;
  return <span className="flex justify-center"><Pie parts={s.parts} n={s.n} r={17} name={model.name} summary={pieSummary(s)} /></span>;
}

export function TalkieCompare({ themes }: { themes: Theme[] }) {
  return (
    <div>
      <PieLegend className="mb-3" />
      <div className={`${cols} items-end border-b border-rule pb-2.5`}>
        <span className="label">No.</span>
        <span className="label">Question</span>
        <span className="label hidden text-center sm:block">Talkie 1930</span>
        <span className="label hidden text-center sm:block">Talkie web</span>
        <span className="hidden sm:block">
          <span className="label block">Shift, 1930 to web</span>
          <span className="flex justify-between font-mono text-[10.5px] text-ink-faint" style={{ width: W }}><span>← No</span><span>Yes →</span></span>
        </span>
      </div>
      {themes.map((theme) => {
        const qs = questionsForTheme(theme.slug).filter((q) => resultsFor(q.id));
        if (!qs.length) return null;
        return (
          <ol key={theme.slug} className="border-b border-rule last:border-b-0">
            <li className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-line pt-7 pb-2.5">
              <Link href={`/themes/${theme.slug}`} className="theme-name text-[16px] hover:underline hover:underline-offset-4">{theme.name}</Link>
              <span className="text-[14px] text-ink-soft">{theme.question}</span>
            </li>
            {qs.map((q) => {
              const r = resultsFor(q.id)!;
              return (
                <li key={q.id} className={`${cols} border-b border-line py-3.5 last:border-b-0`}>
                  <span className="num self-start pt-0.5 font-mono text-xs text-ink-faint">{q.id}</span>
                  <Link href={`/questions/${q.slug}`} className="text-[1.05rem] leading-snug font-medium tracking-[-0.01em] hover:underline hover:underline-offset-4 sm:pr-6">
                    {q.question}
                  </Link>
                  <span className="col-start-2 mt-3 flex items-center gap-4 sm:contents">
                    <PieCell q={r} m={A} />
                    <PieCell q={r} m={B} />
                    <Shift q={r} />
                  </span>
                </li>
              );
            })}
          </ol>
        );
      })}
    </div>
  );
}
