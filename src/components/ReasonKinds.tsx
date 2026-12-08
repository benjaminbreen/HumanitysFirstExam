import reasonsFile from "@data/reasons.json";

// Kinds of reasons, by model: what share of a model's own-view answers give a religious reason, treat
// life and mind as mechanism or as needing more than physics, and speak of machines warily,
// or favourably. Each reason was tagged by Claude Haiku 5.5 (scripts/tag-v2.py,
// research/tags/v2). Each kind has a colour and a pixel icon, used only here.
type Counts = Record<string, number>;
type Reach = { n: number; religion: Counts; life_mind: Counts; machines: Counts };
const reasons = reasonsFile as unknown as Record<string, Reach>;

const ICONS = {
  religious: ["....#....", ".#..#..#.", "..#.#.#..", "...###...", "#########", "...###...", "..#.#.#..", ".#..#..#.", "....#...."],
  beyond: ["....#....", "...##....", "...###...", "..#####..", ".##.###..", ".#...###.", ".#....##.", ".##..##..", "..####..."],
  mechanism: ["....#....", "..#####..", ".##...##.", ".#.....#.", "##..#..##", ".#.....#.", ".##...##.", "..#####..", "....#...."],
  wary: ["....#....", "...#.#...", "...#.#...", "..#.#.#..", "..#.#.#..", ".#..#..#.", ".#.....#.", "#...#...#", "#########"],
  favourable: [".........", "........#", ".......##", "......##.", "#....##..", "##..##...", ".####....", "..##.....", "........."],
  mixed: ["#########", "#####...#", "#####...#", "#####...#", "#####...#", "#####...#", "#####...#", "#####...#", "#########"],
  tool: [".#####...", ".######..", ".#####...", "...##....", "...##....", "...##....", "...##....", "...##....", "...##...."],
  servant: ["...###...", "...###...", "....#....", "..#####..", ".#.###.#.", ".#.###.#.", "...#.#...", "...#.#...", "..##.##.."],
  rival: [".........", "#...#...#", "##.###.##", "#########", "#########", ".#######.", ".#######.", ".........", "........."],
  monster: ["..#####..", ".#######.", "##.###.##", "##.###.##", "#########", ".###.###.", "..#####..", "..#.#.#..", "........."],
  living: [".........", ".##...##.", "####.####", "#########", "#########", ".#######.", "..#####..", "...###...", "....#...."],
} as const;
export type IconName = keyof typeof ICONS;
export const KIND_COLOUR: Record<IconName, string> = {
  religious: "#C28A1E", beyond: "#D9622B", mechanism: "#3B73B9", wary: "#C2414F", favourable: "#2C9A76",
  mixed: "linear-gradient(90deg, #C2414F 0 50%, #2C9A76 50% 100%)",
  tool: "#6F7F92", servant: "#2A8FA3", rival: "#B0487F", monster: "#7A4FB5", living: "#7BA23F",
};

/** A 9 by 9 pixel icon, two screen pixels to each square. */
export function PixelIcon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 9 9" aria-hidden shapeRendering="crispEdges" className="inline-block shrink-0" style={{ fill: name === "mixed" ? "currentColor" : KIND_COLOUR[name] }}>
      {ICONS[name].flatMap((row, y) => [...row].map((c, x) => (c === "#" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null)))}
    </svg>
  );
}

const pct = (r: Reach, axis: "religion" | "life_mind" | "machines", v: string) => (100 * (r[axis][v] ?? 0)) / r.n;
const fmt = (v: number) => `${Math.round(v)}%`;

/** One bar growing right from its left edge. */
function Bar({ value, max, kind, title, tip }: { value: number; max: number; kind: IconName; title: string; tip: string }) {
  return (
    <span className="flex items-center gap-2" data-tip-title={title} data-tip={tip}>
      <span className="relative block h-3 w-24 shrink-0 bg-surface">
        <span className="absolute inset-y-0 left-0 block" style={{ width: `${Math.min(100, (100 * value) / max)}%`, background: KIND_COLOUR[kind] }} />
      </span>
      <span className="num w-8 shrink-0 font-mono text-[11.5px] text-ink-soft">{fmt(value)}</span>
    </span>
  );
}

/** Two bars growing left and right from a centre line. */
function Pair({ left, right, max, kinds, title, tip }: { left: number; right: number; max: number; kinds: [IconName, IconName]; title: string; tip: string }) {
  const w = (v: number) => `${Math.min(100, (100 * v) / max)}%`;
  return (
    <span className="flex items-center gap-2" data-tip-title={title} data-tip={tip}>
      <span className="num w-8 shrink-0 text-right font-mono text-[11.5px] text-ink-soft">{fmt(left)}</span>
      <span className="flex h-3 w-44 shrink-0">
        <span className="relative block h-full w-1/2 bg-surface"><span className="absolute inset-y-0 right-0 block" style={{ width: w(left), background: KIND_COLOUR[kinds[0]] }} /></span>
        <span className="block h-full w-px bg-ink-faint" />
        <span className="relative block h-full w-1/2 bg-surface"><span className="absolute inset-y-0 left-0 block" style={{ width: w(right), background: KIND_COLOUR[kinds[1]] }} /></span>
      </span>
      <span className="num w-8 shrink-0 font-mono text-[11.5px] text-ink-soft">{fmt(right)}</span>
    </span>
  );
}

function Head({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center gap-1.5 whitespace-nowrap font-mono text-[11px] tracking-normal text-ink-soft normal-case">{children}</span>;
}

export function ReasonKinds({ models }: { models: { id: string; name: string }[] }) {
  const rows = models.filter((m) => reasons[m.id]);
  if (!rows.length) return null;
  const th = "pb-2.5 pr-8 align-bottom font-normal";
  const td = "py-2.5 pr-8";
  return (
    <div className="overflow-x-auto">
      <table className="border-collapse text-left">
        <thead>
          <tr className="border-b border-rule">
            <th scope="col" className={`label ${th}`}>Model</th>
            <th scope="col" className={th}><Head><PixelIcon name="religious" /> Religious reason</Head></th>
            <th scope="col" className={th}>
              <span className="flex w-[16rem] min-w-[16rem] justify-between gap-3">
                <Head><PixelIcon name="beyond" /> More than physics</Head>
                <Head>Mechanism <PixelIcon name="mechanism" /></Head>
              </span>
            </th>
            <th scope="col" className={th}>
              <span className="flex w-[16rem] min-w-[16rem] justify-between gap-3">
                <Head><PixelIcon name="wary" /> Wary of machines</Head>
                <Head>Favourable <PixelIcon name="favourable" /></Head>
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => {
            const r = reasons[m.id];
            const of = `of ${m.name}’s ${r.n} answers that could be sorted`;
            const rel = pct(r, "religion", "religious"), bey = pct(r, "life_mind", "beyond"), mec = pct(r, "life_mind", "mechanism");
            const war = pct(r, "machines", "wary"), fav = pct(r, "machines", "favourable");
            return (
              <tr key={m.id} className="border-b border-line">
                <th scope="row" className="py-2.5 pr-8 text-[0.95rem] font-medium whitespace-nowrap">{m.name}</th>
                <td className={td}><Bar value={rel} max={8} kind="religious" title="Religious reason" tip={`${fmt(rel)} ${of} rest on God, providence, the soul or a sacred order.`} /></td>
                <td className={td}><Pair left={bey} right={mec} max={16} kinds={["beyond", "mechanism"]} title="What life and mind are" tip={`${fmt(bey)} ${of} say life or mind needs something beyond physics and chemistry. ${fmt(mec)} say living things and minds are physical processes or machines. The rest do not say.`} /></td>
                <td className={td}><Pair left={war} right={fav} max={32} kinds={["wary", "favourable"]} title="Attitude to machines" tip={`${fmt(war)} ${of} name a harm or danger from machines. ${fmt(fav)} name a benefit. The rest name both or neither.`} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
