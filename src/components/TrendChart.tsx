import type { Model } from "@/lib/data";
import type { ModelMeasure } from "@/lib/measures";

// One measure for each model. On wide screens, models with a release date are placed at that
// date, and a thin line joins each maker's models in date order. The two Talkie 1930 models
// stand in a column of their own at the right: they were trained on text from before 1931, so
// their release date says little about them. On narrow screens the same figures are a ranked list. Each maker
// has a colour and a mark shape; base models have hollow marks. Server-rendered SVG; the measure
// is chosen in the URL (?chart=). Hovering a mark, a line or a legend entry dims the other makers
// and opens a card with the point's figures; this is done in CSS (hoverCss), so the chart stays
// server-rendered.

export type ChartMeasure = "side" | "taken" | "spread";

type Spec = {
  label: string;
  heading: string;
  text: string;
  value: (r: ModelMeasure) => number | null;
  range: (r: ModelMeasure) => [number, number] | null;
  format: (v: number) => string;
  /** Axis bounds and tick step for the values shown. */
  axis: (lo: number, hi: number) => { min: number; max: number; step: number };
};

const pct = (v: number) => `${Math.round(v * 100)}%`;

export const chartMeasures: Record<ChartMeasure, Spec> = {
  side: {
    label: "Takes a side",
    heading: "Share of answers that take a side",
    text: "The share of a model’s answers that say plainly yes or no, rather than partly (including most “it depends” answers) or neither.",
    value: (r) => r.side?.value ?? null,
    range: (r) => (r.side ? [r.side.low, r.side.high] : null),
    format: pct,
    axis: (lo) => ({
      min: Math.max(0, Math.floor((lo - 0.04) * 10) / 10),
      max: 1,
      step: 0.1,
    }),
  },
  taken: {
    label: "Positions taken",
    heading: "Positions taken",
    text: "How many of the positions found in the historical sources a model gave at least once. A position is one of the distinct answers, with its reason, found in writing from 1600 to 1950.",
    value: (r) => r.range,
    range: () => null,
    format: (v) => String(v),
    axis: (_, hi) => ({ min: 0, max: Math.ceil((hi + 1) / 10) * 10, step: 10 }),
  },
  spread: {
    label: "Spread",
    heading: "Spread",
    text: "How many different positions a model’s answers are spread across, on average for each question. A model that gives the same position every time scores 1.",
    value: (r) => r.mean_spread,
    range: (r) =>
      r.spread_range ? [r.spread_range.low, r.spread_range.high] : null,
    format: (v) => v.toFixed(2),
    axis: (_, hi) => ({ min: 1, max: Math.ceil(hi), step: hi > 4 ? 1 : 0.5 }),
  },
};

type Shape = "circle" | "square" | "diamond" | "triangle";
export const makerStyle: Record<string, { color: string; shape: Shape }> = {
  OpenAI: { color: "var(--fam-openai)", shape: "circle" },
  Anthropic: { color: "var(--fam-anthropic)", shape: "square" },
  Google: { color: "var(--fam-google)", shape: "diamond" },
  Alibaba: { color: "var(--fam-alibaba)", shape: "triangle" },
  Talkie: { color: "var(--fam-talkie)", shape: "circle" },
};
export const styleOf = (m: Model) =>
  makerStyle[m.maker] ?? { color: "var(--ink-soft)", shape: "circle" as Shape };
/** Makers in legend order. */
const makerOrder = ["OpenAI", "Anthropic", "Google", "Alibaba", "Talkie"];
const isPeriod = (m: Model) => m.training === "Text published before 1931";

const DAY = 86400000;
const short = (name: string) =>
  name
    .replace(/ \(.*\)$/, "")
    .replace(/^Claude /, "")
    .replace(/^GPT-6\.2 /, "")
    .replace(/ 13B/, "")
    .replace(/ 9B/, "");
const label = (m: Model) => short(m.name);
const dateText = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export function Mark({
  shape,
  color,
  hollow,
  x,
  y,
  size = 1,
}: {
  shape: Shape;
  color: string;
  hollow: boolean;
  x: number;
  y: number;
  size?: number;
}) {
  const fill = hollow ? "var(--bg)" : color;
  const common = {
    fill,
    stroke: hollow ? color : "var(--bg)",
    strokeWidth: hollow ? 2 : 1.5,
  };
  const r = 6.5 * size;
  if (shape === "square")
    return (
      <rect
        x={x - r * 0.85}
        y={y - r * 0.85}
        width={r * 1.7}
        height={r * 1.7}
        rx={1.5}
        {...common}
      />
    );
  if (shape === "diamond")
    return (
      <path
        d={`M${x} ${y - r * 1.15}L${x + r * 1.15} ${y}L${x} ${y + r * 1.15}L${x - r * 1.15} ${y}Z`}
        {...common}
      />
    );
  if (shape === "triangle")
    return (
      <path
        d={`M${x} ${y - r * 1.15}L${x + r * 1.1} ${y + r * 0.8}L${x - r * 1.1} ${y + r * 0.8}Z`}
        {...common}
      />
    );
  return <circle cx={x} cy={y} r={r} {...common} />;
}

/** Class for everything that belongs to one maker: marks, lines, legend entries. */
export const makerClass = (maker: string) => `mk-${maker.replace(/\W/g, "")}`;

// Pointing at any element of a maker (class h plus its maker class) dims the other makers.
// Pointing at mark i also opens tip i. Scoped by a chart id so two charts do not interfere.
export function hoverCss(id: string, makers: string[], n: number) {
  // Legend entries outside the chart join in through data-chart.
  const on = (sel: string) =>
    `body:has(:is(#${id} ${sel},${sel}[data-chart="${id}"]):is(:hover,:focus-visible))`;
  const dim =
    `#${id} .fade{transition:opacity .15s}` +
    `${on(".h")} #${id} .fade{opacity:.18}`;
  const keep = makers
    .map(
      (mk) =>
        `${on(`.h.${makerClass(mk)}`)} #${id} .fade.${makerClass(mk)}{opacity:1}`,
    )
    .join("");
  const lead = makers
    .map(
      (mk) =>
        `${on(`.h.${makerClass(mk)}`)} #${id} .ln.${makerClass(mk)}{stroke-opacity:.9;stroke-width:2.25}`,
    )
    .join("");
  const tips = Array.from(
    { length: n },
    (_, i) => `${on(`.pt${i}`)} #${id} .tip${i}{opacity:1;visibility:visible}`,
  ).join("");
  return (
    dim +
    keep +
    lead +
    tips +
    `#${id} .pt:is(:hover,:focus-visible) .bar{stroke-opacity:.75}#${id} .pt{outline:none}`
  );
}

/** A card of figures, placed over the chart at (px, py) in viewBox units. */
export function Tip({
  i,
  px,
  py,
  W,
  H,
  children,
}: {
  i: number;
  px: number;
  py: number;
  W: number;
  H: number;
  children: React.ReactNode;
}) {
  const below = py < 130;
  const edge = px / W > 0.78 ? "right" : px / W < 0.16 ? "left" : "mid";
  return (
    <div
      aria-hidden
      className={`tip${i} pointer-events-none invisible absolute z-20 w-max max-w-[17rem] rounded-[3px] bg-[#141414] px-3 pt-2 pb-2.5 text-[12.5px] leading-snug text-[#cfcec8] opacity-0 shadow-[0_8px_30px_rgba(0,0,0,0.22)] transition-opacity duration-100`}
      style={{
        left: `${(px / W) * 100}%`,
        top: `${(py / H) * 100}%`,
        transform: `translate(${edge === "right" ? "calc(-100% + 12px)" : edge === "left" ? "-12px" : "-50%"}, ${below ? "18px" : "calc(-100% - 18px)"})`,
      }}
    >
      {children}
    </div>
  );
}

type Point = { r: ModelMeasure; m: Model; v: number; t: number | null };

function hoverText(p: Point, spec: Spec, measure: ChartMeasure) {
  const range = spec.range(p.r);
  const when = p.m.released
    ? `, released ${dateText(p.m.released)}`
    : p.m.training
      ? `, trained on ${p.m.training.toLowerCase()}`
      : "";
  return `${p.m.name.replace(/ \(.*\)$/, "")}${when}. ${spec.label}: ${spec.format(p.v)}${range ? ` (95% range ${spec.format(range[0])} to ${spec.format(range[1])})` : measure === "taken" ? ` of ${p.r.positions_in_key}` : ""}.`;
}

function TipBody({
  p,
  spec,
  measure,
}: {
  p: Point;
  spec: Spec;
  measure: ChartMeasure;
}) {
  const range = spec.range(p.r),
    s = styleOf(p.m);
  return (
    <>
      <span className="block font-medium text-white">
        {p.m.name.replace(/ \(.*\)$/, "")}
      </span>
      <span className="block text-[11.5px] text-[#9a9a96]">
        {p.m.maker} · {p.m.kind === "Base" ? "base model" : "chat model"} ·{" "}
        {p.m.released
          ? `released ${dateText(p.m.released)}`
          : `trained on ${p.m.training.toLowerCase()}`}
      </span>
      <span className="mt-1.5 flex items-baseline gap-2">
        <span className="text-[#9a9a96]">{spec.label}</span>
        <span
          className="num font-mono text-[17px] font-medium"
          style={{ color: `color-mix(in oklab, ${s.color} 55%, white)` }}
        >
          {spec.format(p.v)}
        </span>
        {measure === "taken" && (
          <span className="num font-mono text-[#9a9a96]">
            of {p.r.positions_in_key}
          </span>
        )}
      </span>
      {range && (
        <span className="num block font-mono text-[11.5px] text-[#9a9a96]">
          95% range {spec.format(range[0])} to {spec.format(range[1])}
        </span>
      )}
    </>
  );
}

function points(rows: ModelMeasure[], models: Model[], spec: Spec): Point[] {
  const byId = new Map(models.map((m) => [m.id, m]));
  return rows.flatMap((r) => {
    const m = byId.get(r.model),
      v = spec.value(r);
    return m && v !== null
      ? [{ r, m, v, t: m.released ? Date.parse(m.released) : null }]
      : [];
  });
}

// The axis fits the chat models. A base model beyond it (Talkie 1930 base, whose spread is far
// above the rest) is drawn at the edge with an arrow, so the others are not squeezed together.
function yAxis(pts: Point[], spec: Spec) {
  const chat = pts.filter((p) => p.m.kind === "Chat");
  const all = (chat.length ? chat : pts).flatMap((p) => [
    p.v,
    ...(spec.range(p.r) ?? []),
  ]);
  const { min, max, step } = spec.axis(Math.min(...all), Math.max(...all));
  const ticks: number[] = [];
  for (let v = min; v <= max + 1e-9; v += step)
    ticks.push(Math.round(v * 100) / 100);
  return { min, max, ticks };
}

const tickText = (measure: ChartMeasure, spec: Spec, v: number) =>
  measure === "spread" ? v.toFixed(1) : spec.format(v);

// Rough text widths for label placement: Instrument Sans at 12px, IBM Plex Mono at 11px.
const labelWidth = (name: string, value: string) =>
  name.length * 6.4 + 5 + value.length * 6.7;

function Wide({
  pts,
  spec,
  measure,
}: {
  pts: Point[];
  spec: Spec;
  measure: ChartMeasure;
}) {
  const W = 1088,
    H = 470,
    L = 52,
    T = 46,
    B = 40;
  const period = pts.filter((p) => isPeriod(p.m));
  const dated = pts
    .filter((p) => !isPeriod(p.m) && p.t !== null)
    .sort((a, b) => a.t! - b.t! || a.m.name.localeCompare(b.m.name));
  // The time axis ends where Talkie's column begins.
  const colW = period.length ? 190 : 0,
    P = W - colW - 40;
  const { min, max, ticks } = yAxis(pts, spec);

  // Time axis from the January or July before the first release to the one after the last.
  const half = (t: number, up: boolean) => {
    const d = new Date(t);
    const m = d.getUTCMonth() < 6 ? 0 : 6;
    return up
      ? Date.UTC(d.getUTCFullYear() + (m === 6 ? 1 : 0), m === 6 ? 0 : 6, 1)
      : Date.UTC(d.getUTCFullYear(), m, 1);
  };
  const t0 = half(dated[0].t!, false),
    t1 = half(dated[dated.length - 1].t!, true);
  const x = (t: number) => L + 10 + ((t - t0) / (t1 - t0)) * (P - L - 20);
  const y = (v: number) =>
    T +
    (1 - (Math.min(max, Math.max(min, v)) - min) / (max - min)) * (H - T - B);
  const xTicks: number[] = [];
  for (
    let d = new Date(t0);
    d.getTime() <= t1;
    d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 6, 1))
  )
    xTicks.push(d.getTime());

  // Models released within three weeks of each other are set side by side.
  const marks: (Point & { px: number; py: number })[] = [];
  let cluster: Point[] = [];
  const flush = () => {
    const mid = x(cluster.reduce((s, p) => s + p.t!, 0) / cluster.length);
    cluster.forEach((p, j) =>
      marks.push({
        ...p,
        px: mid + (j - (cluster.length - 1) / 2) * 20,
        py: y(p.v),
      }),
    );
    cluster = [];
  };
  for (const p of dated) {
    if (cluster.length && p.t! - cluster[0].t! >= 21 * DAY) flush();
    cluster.push(p);
  }
  flush();
  const colX = W - colW + 24;
  period.forEach((p, j) => marks.push({ ...p, px: colX + j * 18, py: y(p.v) }));

  // A line through each maker's dated models, in release order.
  const lines = makerOrder.flatMap((mk) => {
    const ms = marks
      .filter((p) => p.m.maker === mk && !isPeriod(p.m) && p.m.kind === "Chat")
      .sort((a, b) => a.t! - b.t!);
    return ms.length > 1
      ? [
          {
            mk,
            ms,
            d: ms.map((p, i) => `${i ? "L" : "M"}${p.px} ${p.py}`).join(""),
          },
        ]
      : [];
  });
  // Points every 6 units along the lines, so labels can keep off them where there is room.
  const lineBoxes = lines.flatMap(({ ms }) =>
    ms.slice(1).flatMap((b, k) => {
      const a = ms[k],
        n = Math.max(1, Math.ceil(Math.hypot(b.px - a.px, b.py - a.py) / 6));
      return Array.from({ length: n + 1 }, (_, j) => {
        const cx = a.px + ((b.px - a.px) * j) / n,
          cy = a.py + ((b.py - a.py) * j) / n;
        return { x0: cx - 1.5, x1: cx + 1.5, y0: cy - 1.5, y1: cy + 1.5 };
      });
    }),
  );

  // Labels: each goes to the right or left of its mark, moved up or down as little as needed to
  // clear the marks and the labels already placed. Lowest-placed first, so the crowd fans out.
  type Box = { x0: number; x1: number; y0: number; y1: number };
  const hit = (a: Box, b: Box) =>
    a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
  const markBoxes: Box[] = marks.map((p) => ({
    x0: p.px - 8,
    x1: p.px + 8,
    y0: p.py - 8,
    y1: p.py + 8,
  }));
  // The column heading and its foot are kept clear too.
  const taken: Box[] = period.length
    ? [{ x0: W - colW, x1: W, y0: 0, y1: 22 }]
    : [];
  const offsets = [0, -15, 15, -30, 30, -45, 45, -60, 60, -75, 75, -90, 90];
  const labels = new Map<string, { lx: number; ly: number; left: boolean }>();
  for (const p of [...marks].sort((a, b) => a.px - b.px)) {
    const w = labelWidth(label(p.m), spec.format(p.v));
    const inPeriod = isPeriod(p.m);
    const lo = inPeriod ? W - colW : L,
      hi = inPeriod ? W : W - colW - 4;
    let best: { lx: number; ly: number; left: boolean } | null = null;
    // First try to keep clear of the lines as well; if no place does, allow crossing them.
    search: for (const avoidLines of [true, false]) {
      for (const dy of offsets) {
        for (const left of inPeriod ? [false] : [false, true]) {
          const lx = left
            ? p.px - 12
            : inPeriod
              ? colX + (period.length - 1) * 18 + 12
              : p.px + 12;
          const ly = p.py + dy;
          const box = {
            x0: left ? lx - w : lx,
            x1: left ? lx : lx + w,
            y0: ly - 9,
            y1: ly + 6,
          };
          if (box.x0 < lo || box.x1 > hi || box.y0 < 4 || box.y1 > H - B - 2)
            continue;
          if (
            taken.some((b) => hit(b, box)) ||
            markBoxes.some((b) => hit(b, box))
          )
            continue;
          if (
            avoidLines &&
            Math.abs(dy) <= 45 &&
            lineBoxes.some((b) => hit(b, box))
          )
            continue;
          if (avoidLines && Math.abs(dy) > 45) continue;
          best = { lx, ly, left };
          taken.push(box);
          break search;
        }
      }
    }
    labels.set(p.r.model, best ?? { lx: p.px + 12, ly: p.py, left: false });
  }

  const id = `trend-${measure}`;
  const makers = [...new Set(marks.map((p) => p.m.maker))];

  return (
    <div id={id} className="relative">
      <style>{hoverCss(id, makers, marks.length)}</style>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="block w-full"
        role="img"
        aria-label={`${spec.label} for each model, by release date`}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line
              x1={L}
              x2={W}
              y1={y(v)}
              y2={y(v)}
              stroke={v === min ? "var(--rule)" : "var(--line)"}
              strokeWidth={1}
            />
            <text
              x={L - 10}
              y={y(v) + 4}
              textAnchor="end"
              className="num fill-ink-faint font-mono text-[11px]"
            >
              {tickText(measure, spec, v)}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <g key={t}>
            <line
              x1={x(t)}
              x2={x(t)}
              y1={y(min)}
              y2={y(min) + 5}
              stroke="var(--rule)"
              strokeWidth={1}
            />
            <text
              x={x(t)}
              y={y(min) + 21}
              textAnchor="middle"
              className="fill-ink-faint font-mono text-[11px]"
            >
              {new Date(t).toLocaleDateString("en-GB", {
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </text>
          </g>
        ))}
        {period.length > 0 && (
          <g>
            <rect
              x={W - colW}
              y={0}
              width={colW}
              height={H - B}
              fill="var(--surface)"
              opacity={0.6}
            />
            <line
              x1={W - colW}
              x2={W - colW}
              y1={0}
              y2={y(min)}
              stroke="var(--rule)"
              strokeWidth={1}
            />
            <text
              x={W - colW + 12}
              y={16}
              className="fill-ink-soft font-mono text-[10.5px] tracking-[0.06em] uppercase"
            >
              Trained before 1931
            </text>
            <text
              x={W - colW + 12}
              y={y(min) + 21}
              className="fill-ink-faint font-mono text-[11px]"
            >
              no date axis
            </text>
          </g>
        )}
        {lines.map(({ mk, d }) => (
          <g key={mk} className={`fade h ${makerClass(mk)}`}>
            <path
              className={`ln ${makerClass(mk)}`}
              d={d}
              fill="none"
              stroke={makerStyle[mk].color}
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeLinejoin="round"
              style={{ transition: "stroke-opacity .15s, stroke-width .15s" }}
            />
            {/* A wide invisible stroke makes the thin line easy to point at. */}
            <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
          </g>
        ))}
        {marks.map((p, i) => {
          const range = spec.range(p.r),
            s = styleOf(p.m),
            lab = labels.get(p.r.model)!;
          const dy = lab.ly - p.py;
          return (
            <g
              key={p.r.model}
              tabIndex={0}
              aria-label={hoverText(p, spec, measure)}
              className={`pt pt${i} fade h ${makerClass(p.m.maker)} cursor-default`}
            >
              <circle cx={p.px} cy={p.py} r={14} fill="transparent" />
              {range && (
                <line
                  className="bar"
                  x1={p.px}
                  x2={p.px}
                  y1={y(range[1])}
                  y2={y(range[0])}
                  stroke={s.color}
                  strokeOpacity={0.35}
                  strokeWidth={3}
                  strokeLinecap="round"
                  style={{ transition: "stroke-opacity .15s" }}
                />
              )}
              {Math.abs(dy) > 3 && (
                <line
                  x1={p.px + (lab.left ? -6 : 6)}
                  y1={p.py}
                  x2={lab.lx + (lab.left ? 2 : -2)}
                  y2={lab.ly - 1}
                  stroke="var(--rule)"
                  strokeWidth={0.75}
                />
              )}
              <Mark
                shape={s.shape}
                color={s.color}
                hollow={p.m.kind === "Base"}
                x={p.px}
                y={p.py}
              />
              {p.v > max && (
                <path
                  d={`M${p.px - 5} ${p.py - 12}L${p.px} ${p.py - 19}L${p.px + 5} ${p.py - 12}`}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={1.5}
                />
              )}
              {/* A halo in the page colour keeps grid lines from striking through a name. */}
              <text
                x={lab.lx}
                y={lab.ly + 4}
                textAnchor={lab.left ? "end" : "start"}
                className="fill-ink text-[12px]"
                stroke="var(--bg)"
                strokeWidth={4}
                strokeLinejoin="round"
                style={{ paintOrder: "stroke" }}
              >
                {label(p.m)}{" "}
                <tspan
                  className="num font-mono text-[11px]"
                  style={{ fill: s.color }}
                >
                  {spec.format(p.v)}
                </tspan>
              </text>
            </g>
          );
        })}
      </svg>
      {marks.map((p, i) => (
        <Tip key={p.r.model} i={i} px={p.px} py={p.py} W={W} H={H}>
          <TipBody p={p} spec={spec} measure={measure} />
        </Tip>
      ))}
    </div>
  );
}

/** Narrow screens: one row per model, highest value first. */
function Ranked({
  pts,
  spec,
  measure,
}: {
  pts: Point[];
  spec: Spec;
  measure: ChartMeasure;
}) {
  const W = 400,
    row = 30,
    T = 26,
    N = 132,
    V = 172,
    R = 14;
  const sorted = [...pts].sort((a, b) => b.v - a.v);
  const H = T + sorted.length * row + 6;
  const { min, max, ticks } = yAxis(pts, spec);
  const x = (v: number) =>
    V +
    10 +
    ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * (W - V - 10 - R);
  const shown = ticks.filter((_, i) => ticks.length <= 6 || i % 2 === 0);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="block w-full"
      role="img"
      aria-label={`${spec.label} for each model, highest first`}
    >
      {shown.map((v) => (
        <g key={v}>
          <line
            x1={x(v)}
            x2={x(v)}
            y1={T - 6}
            y2={H}
            stroke="var(--line)"
            strokeWidth={1}
          />
          <text
            x={x(v)}
            y={T - 12}
            textAnchor="middle"
            className="num fill-ink-faint font-mono text-[10.5px]"
          >
            {tickText(measure, spec, v)}
          </text>
        </g>
      ))}
      {sorted.map((p, i) => {
        const cy = T + i * row + row / 2,
          s = styleOf(p.m),
          range = spec.range(p.r);
        return (
          <g key={p.r.model}>
            <title>{hoverText(p, spec, measure)}</title>
            <text x={0} y={cy + 4.5} className="fill-ink text-[13px]">
              {short(p.m.name.replace(/^GPT-6\.2 /, "GPT-6.2\u00a0"))}
            </text>
            <text
              x={N + 34}
              y={cy + 4.5}
              textAnchor="end"
              className="num font-mono text-[12px]"
              style={{ fill: s.color }}
            >
              {spec.format(p.v)}
            </text>
            {range && (
              <line
                x1={x(range[0])}
                x2={x(range[1])}
                y1={cy}
                y2={cy}
                stroke={s.color}
                strokeOpacity={0.35}
                strokeWidth={3}
                strokeLinecap="round"
              />
            )}
            <Mark
              shape={s.shape}
              color={s.color}
              hollow={p.m.kind === "Base"}
              x={x(p.v)}
              y={cy}
              size={0.9}
            />
            {p.v > max && (
              <path
                d={`M${x(p.v) + 9} ${cy - 4}L${x(p.v) + 13} ${cy}L${x(p.v) + 9} ${cy + 4}`}
                fill="none"
                stroke={s.color}
                strokeWidth={1.5}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function TrendChart({
  rows,
  models,
  measure,
}: {
  rows: ModelMeasure[];
  models: Model[];
  measure: ChartMeasure;
}) {
  const spec = chartMeasures[measure];
  const pts = points(rows, models, spec);
  if (pts.filter((p) => p.t !== null && !isPeriod(p.m)).length < 2) return null;
  return (
    <>
      <div className="hidden md:block">
        <Wide pts={pts} spec={spec} measure={measure} />
      </div>
      <div className="md:hidden">
        <Ranked pts={pts} spec={spec} measure={measure} />
      </div>
    </>
  );
}

// Legend entries carry their maker's class: pointing at one dims the other makers in the chart
// whose id is given.
export function TrendLegend({
  rows,
  models,
  chart,
}: {
  rows: ModelMeasure[];
  models: Model[];
  chart?: string;
}) {
  const shown = new Set(
    rows.flatMap((r) =>
      models.filter((m) => m.id === r.model).map((m) => m.maker),
    ),
  );
  const hasBase = rows.some(
    (r) => models.find((m) => m.id === r.model)?.kind === "Base",
  );
  const item = "inline-flex items-center gap-1.5";
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11.5px] text-ink-soft">
      {makerOrder
        .filter((mk) => shown.has(mk))
        .map((mk) => (
          <li
            key={mk}
            className={`${item} ${chart ? `h ${makerClass(mk)} cursor-default` : ""}`}
            data-chart={chart}
          >
            <svg aria-hidden width={14} height={14} viewBox="-7 -7 14 14">
              <Mark
                shape={makerStyle[mk].shape}
                color={makerStyle[mk].color}
                hollow={false}
                x={0}
                y={0}
                size={0.8}
              />
            </svg>
            {mk}
          </li>
        ))}
      {hasBase && (
        <li className={item}>
          <svg aria-hidden width={14} height={14} viewBox="-7 -7 14 14">
            <Mark
              shape="circle"
              color="var(--ink-soft)"
              hollow
              x={0}
              y={0}
              size={0.75}
            />
          </svg>
          Hollow: base model, not tuned for conversation
        </li>
      )}
    </ul>
  );
}
