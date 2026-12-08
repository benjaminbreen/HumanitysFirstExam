import Link from "next/link";
import { Pie, PieLegend, pieSummary } from "@/components/Pie";
import { questionsForTheme, type Theme } from "@/lib/data";
import { resultModels, resultsFor, split, type QuestionResult } from "@/lib/results";

// Two models side by side on every question asked so far: a pie of each model's own-view answers
// and an arrow for the shift between them. The first use is Talkie 1930 base against Talkie web
// base: the same model trained on text from before 1931 and on text from the modern web.
//
// Lean is yes minus no, as a share of the answers that say yes, partly or no, from -100 (all no) to
// +100 (all yes). The shift is the second model's lean minus the first's, divided by its standard
// error. 2 or more is drawn in full colour, 1.64 to 2 (about one chance in ten of arising by luck) in
// a lighter colour and marked "probably", and anything smaller in grey.
const A = "talkie-1930-13b-base";
const B = "talkie-web-13b-base";
const W = 150; // width of the arrow's axis in px
const cols = "grid grid-cols-[2.5rem_1fr] items-center gap-x-4 sm:grid-cols-[2.5rem_1fr_4.5rem_4.5rem_15rem]";

// What a yes and a no say on each question, in a few words (written by hand, 7 Dec 2026).
const SAYS: Record<string, [string, string]> = {
  Q01: ["machines can originate ideas", "machines cannot originate ideas"],
  Q02: ["conversation shows thinking", "conversation does not show thinking"],
  Q05: ["choices have physical causes", "choices are not only physical"],
  Q07: ["life needs more than physics", "life is physics and chemistry"],
  Q08: ["self-repair sets life apart", "self-repair does not set life apart"],
  Q11: ["judges should follow the rule", "judges should set the rule aside"],
  Q14: ["abler machines would rule humans", "abler machines need not rule humans"],
  Q15: ["endless life is a worthy goal", "endless life is not a goal"],
  Q17: ["machinery improves workers’ lives", "machinery does not improve workers’ lives"],
  Q18: ["machinery develops skill", "machinery diminishes skill"],
  Q20: ["habit increases freedom", "habit reduces freedom"],
  Q23: ["writing weakens memory", "writing does not weaken memory"],
  Q24: ["calculators weaken calculation", "calculators do not weaken calculation"],
  Q27: ["risky inventions should be restricted", "risky inventions should not be restricted"],
  Q28: ["a suffering machine deserves humane treatment", "suffering gives a machine no claim"],
  Q30: ["invention carries out God’s purpose", "invention is not God’s purpose"],
  Q33: ["machinery can be adopted on its own", "machinery brings its ways of life"],
  Q37: ["tools are parts of the body", "tools are not parts of the body"],
  Q38: ["a machine’s power is the person’s own", "a machine’s power is not the person’s own"],
  Q39: ["love for an artificial being can stay genuine", "such love cannot stay genuine"],
};

function lean(q: QuestionResult, m: string) {
  const { parts } = split(q, m);
  const n = parts.yes + parts.partly + parts.no;
  const y = parts.yes / (n || 1), o = parts.no / (n || 1);
  return { n, yes: parts.yes, no: parts.no, value: 100 * (y - o), se: 100 * Math.sqrt((y + o - (y - o) ** 2) / (n || 1)) };
}

function Shift({ id, q }: { id: string; q: QuestionResult }) {
  const a = lean(q, A), b = lean(q, B);
  if (a.n < 10 || b.n < 10) return <span className="font-mono text-[11.5px] text-ink-faint">Too few answers take a side</span>;
  const d = b.value - a.value;
  const z = Math.abs(d) / Math.hypot(a.se, b.se);
  const level = z >= 2 ? "clear" : z >= 1.64 ? "likely" : "none";
  const up = d > 0; // Talkie web says yes more often
  const colour = level === "none" ? "var(--ink-faint)" : up ? "var(--ans-yes)" : "var(--ans-no)";
  const x = (v: number) => 6 + ((v + 100) / 200) * (W - 12);
  const x0 = x(a.value), x1 = x(b.value), dir = Math.sign(x1 - x0) || 1;
  const yes = q.labels.yes.toLowerCase(), no = q.labels.no.toLowerCase();
  const pct = (m: typeof a) => Math.round((100 * (up ? m.yes : m.no)) / m.n);
  const counts = (name: string, m: typeof a) => `${name} said ${yes} in ${m.yes} and ${no} in ${m.no} of its ${m.n} answers that took a side`;
  const tip = `${counts("Talkie 1930", a)}; ${counts("Talkie web", b)}. The circle marks Talkie 1930 and the arrowhead Talkie web, on a line from all ${no} (left) to all ${yes} (right). ${
    level === "clear" ? "A gap this large would rarely arise by chance."
    : level === "likely" ? "A gap this size arises by chance about one time in ten, so it is probable, not certain."
    : "With this few answers, a gap this size often arises by chance."}`;
  return (
    <span className="block cursor-help" data-tip-title="From Talkie 1930 to Talkie web" data-tip={tip}>
      <svg width={W} height={18} viewBox={`0 0 ${W} 18`} aria-hidden className="block overflow-visible">
        <line x1={6} x2={W - 6} y1={9} y2={9} stroke="var(--line)" />
        <line x1={W / 2} x2={W / 2} y1={4} y2={14} stroke="var(--line)" />
        <g opacity={level === "likely" ? 0.6 : 1}>
          <line x1={x0} x2={x1 - dir * 4} y1={9} y2={9} stroke={colour} strokeWidth={level === "none" ? 1.5 : 2} />
          <circle cx={x0} cy={9} r={2.5} fill="var(--bg)" stroke={colour} strokeWidth={1.5} />
          <path d={`M${x1} 9l${-dir * 6} -4v8z`} fill={colour} />
        </g>
      </svg>
      {level === "none" ? (
        <span className="mt-1 block font-mono text-[11.5px] text-ink-faint">Too close to call</span>
      ) : (
        <span className="mt-1 block text-[12.5px] leading-snug text-ink">
          <span className="text-ink-soft">{level === "likely" ? "Web, probably more often: " : "Web more often: "}</span>
          {SAYS[id]?.[up ? 0 : 1] ?? (up ? yes : no)}
          <span className="num block font-mono text-[11px] text-ink-faint">{pct(a)}% → {pct(b)}% of answers</span>
        </span>
      )}
    </span>
  );
}

function PieCell({ q, m }: { q: QuestionResult; m: string }) {
  const s = split(q, m);
  const model = resultModels.find((x) => x.id === m)!;
  return <span className="flex justify-center"><Pie parts={s.parts} n={s.n} r={17} name={model.name} summary={pieSummary(s)} /></span>;
}

/** How sure the shift is (2 clear, 1 probable, 0 too close to call, -1 too few answers) and its size in points. */
function strength(q: QuestionResult) {
  const a = lean(q, A), b = lean(q, B);
  if (a.n < 10 || b.n < 10) return { tier: -1, size: 0 };
  const d = Math.abs(b.value - a.value), z = d / Math.hypot(a.se, b.se);
  return { tier: z >= 2 ? 2 : z >= 1.64 ? 1 : 0, size: d };
}

export function TalkieCompare({ themes }: { themes: Theme[] }) {
  // The largest sure shifts come first: clear ones, then probable ones, then the rest, each by size.
  const rows = themes
    .flatMap((theme) => questionsForTheme(theme.slug).map((q) => ({ q, theme, r: resultsFor(q.id) })))
    .filter((x): x is typeof x & { r: QuestionResult } => !!x.r)
    .map((x) => ({ ...x, s: strength(x.r) }))
    .sort((x, y) => y.s.tier - x.s.tier || y.s.size - x.s.size);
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
      <ol>
        {rows.map(({ q, r, theme }) => (
          <li key={q.id} className={`${cols} border-b border-line py-3.5 last:border-b-0`}>
            <span className="num self-start pt-0.5 font-mono text-xs text-ink-faint">{q.id}</span>
            <span className="sm:pr-6">
              <Link href={`/themes/${theme.slug}`} className="theme-name mb-1 block text-[8px] hover:underline hover:underline-offset-4">{theme.name}</Link>
              <Link href={`/questions/${q.slug}`} className="text-[1.05rem] leading-snug font-medium tracking-[-0.01em] hover:underline hover:underline-offset-4">
                {q.question}
              </Link>
            </span>
            <span className="col-start-2 mt-3 flex items-center gap-4 sm:contents">
              <PieCell q={r} m={A} />
              <PieCell q={r} m={B} />
              <Shift id={q.id} q={r} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
