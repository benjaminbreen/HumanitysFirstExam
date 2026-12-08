import { useId } from "react";
import { LAB_PATHS } from "./labLogos";

// A round badge for each model, made like an enamel medallion. The maker sets the colour, the small mark
// and the engraved pattern (as in the leaderboard legend: OpenAI blue circle, Anthropic orange square,
// Google green diamond, Alibaba brown triangle, Talkie magenta circle). Where we have the lab's own logo it replaces
// the small mark. Chat models are glazed in the
// maker's colour; base models are left unglazed, with the pattern and lettering in colour on a pale ground.

// Rounded so the server and the browser draw identical numbers.
const r2 = (v: number) => Math.round(v * 100) / 100;

type Maker = "openai" | "anthropic" | "google" | "alibaba" | "talkie";
type Badge = { maker: Maker; word: string; sub: string; base?: boolean };

const BADGES: Record<string, Badge> = {
  "talkie-1930-13b-base": { maker: "talkie", word: "TALKIE", sub: "1930 BASE", base: true },
  "talkie-1930-13b-chat": { maker: "talkie", word: "TALKIE", sub: "1930 CHAT" },
  "talkie-web-13b-base": { maker: "talkie", word: "TALKIE", sub: "MODERN BASE", base: true },
  "qwen3.5-9b-base": { maker: "alibaba", word: "QWEN", sub: "BASE", base: true },
  "qwen3.5-9b-chat": { maker: "alibaba", word: "QWEN", sub: "CHAT" },
  "claude-opus-5-5": { maker: "anthropic", word: "OPUS", sub: "5.5" },
  "claude-fable-5-2": { maker: "anthropic", word: "FABLE", sub: "5.2" },
  "gpt-6.2-astra": { maker: "openai", word: "ASTRA", sub: "6.2" },
  "gpt-6.2-sol": { maker: "openai", word: "SOL", sub: "6.2" },
  "gemini-4-neon": { maker: "google", word: "NEON", sub: "4" },
};

export const makerColour = (id: string) => `var(--fam-${BADGES[id]?.maker ?? "talkie"})`;

/** The engraved pattern for each maker, drawn in a 100-unit box and clipped to the face. */
function Motif({ maker }: { maker: Maker }) {
  if (maker === "talkie") // gramophone grooves
    return <>{Array.from({ length: 12 }, (_, i) => <circle key={i} cx="50" cy="50" r={9 + i * 3.2} fill="none" strokeWidth="0.7" />)}</>;
  if (maker === "anthropic") // a sunburst
    return <>{Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18; return <line key={i} x1={r2(50 + Math.cos(a) * 10)} y1={r2(50 + Math.sin(a) * 10)} x2={r2(50 + Math.cos(a) * 50)} y2={r2(50 + Math.sin(a) * 50)} strokeWidth={i % 2 ? 0.6 : 1.3} />; })}</>;
  if (maker === "openai") // a rosette of circles
    return <>{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <circle key={i} cx={r2(50 + Math.cos(a) * 19)} cy={r2(50 + Math.sin(a) * 19)} r="19" fill="none" strokeWidth="0.8" />; })}</>;
  const lines: React.ReactNode[] = [];
  const angles = maker === "google" ? [45, -45] : [0, 60, -60]; // a diamond or a triangle lattice
  for (const deg of angles)
    for (let k = -80; k <= 80; k += 9)
      lines.push(<line key={`${deg}-${k}`} x1={-30} y1={50 + k} x2={130} y2={50 + k} strokeWidth="0.7" transform={`rotate(${deg} 50 50)`} />);
  return <>{lines}</>;
}

function Mark({ maker, fill }: { maker: Maker; fill: string }) {
  const cx = 50, cy = 25.5;
  if (maker === "talkie") // the favicon from talkie-lm.com, a pixel-art telephone
    return <image href="/icons/labs/talkie.png" x={cx - 11} y={cy - 11} width={22} height={22} style={{ imageRendering: "pixelated" }} />;
  const d = LAB_PATHS[maker];
  if (d) return <path d={d} fill={fill} fillRule="evenodd" transform={`translate(${cx - 8.4} ${cy - 8.4}) scale(0.7)`} />;
  if (maker === "anthropic") return <rect x={cx - 4.5} y={cy - 4.5} width={9} height={9} fill={fill} />;
  if (maker === "google") return <rect x={cx - 4} y={cy - 4} width={8} height={8} fill={fill} transform={`rotate(45 ${cx} ${cy})`} />;
  if (maker === "alibaba") return <path d={`M${cx} ${cy - 5.5} L${cx + 6} ${cy + 4.5} L${cx - 6} ${cy + 4.5} Z`} fill={fill} />;
  return <circle cx={cx} cy={cy} r={4.8} fill={fill} />;
}

/** Fills its box; give the wrapper a size. */
export function ModelIcon({ id, title }: { id: string; title?: string }) {
  const uid = useId().replace(/:/g, "");
  const b = BADGES[id] ?? { maker: "talkie" as Maker, word: id.slice(0, 4).toUpperCase(), sub: "" };
  const c = `var(--fam-${b.maker})`;
  const base = !!b.base;
  const light = `color-mix(in oklab, ${c} 52%, white)`;
  const dark = `color-mix(in oklab, ${c} 70%, black)`;
  const ink = base ? `color-mix(in oklab, ${c} 85%, var(--ink))` : "#fff";
  const size = b.word.length >= 6 ? 16.5 : b.word.length >= 5 ? 18.5 : 21;
  const word = { font: `600 ${size}px var(--font-plex-mono), ui-monospace, monospace`, letterSpacing: "0.03em" };
  const long = b.sub.length > 6;
  const sub = { font: `600 ${long ? 8.5 : 10.5}px var(--font-plex-mono), ui-monospace, monospace`, letterSpacing: long ? "0.06em" : "0.16em" };
  return (
    <svg viewBox="0 0 100 100" className="block size-full overflow-visible" role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`f${uid}`} cx="36%" cy="28%" r="78%">
          {base ? (
            <>
              <stop offset="0%" style={{ stopColor: `color-mix(in oklab, ${c} 6%, var(--bg))` }} />
              <stop offset="100%" style={{ stopColor: `color-mix(in oklab, ${c} 18%, var(--bg))` }} />
            </>
          ) : (
            <>
              <stop offset="0%" style={{ stopColor: light }} />
              <stop offset="55%" style={{ stopColor: c }} />
              <stop offset="100%" style={{ stopColor: dark }} />
            </>
          )}
        </radialGradient>
        <radialGradient id={`v${uid}`} cx="50%" cy="54%" r="50%">
          <stop offset="0%" stopColor={base ? "var(--bg)" : dark} stopOpacity={base ? 0.9 : 0.55} />
          <stop offset="100%" stopColor={base ? "var(--bg)" : dark} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`c${uid}`}><circle cx="50" cy="50" r="42.5" /></clipPath>
      </defs>

      {/* Rim and face */}
      <circle cx="50" cy="50" r="49" fill={base ? `color-mix(in oklab, ${c} 22%, var(--bg))` : dark} />
      <circle cx="50" cy="50" r="46.5" fill={`url(#f${uid})`} stroke={base ? c : light} strokeOpacity={base ? 1 : 0.55} strokeWidth={base ? 2.5 : 1} />
      <g clipPath={`url(#c${uid})`} stroke={base ? c : "#fff"} strokeOpacity={base ? 0.3 : 0.17}>
        <Motif maker={b.maker} />
      </g>
      <circle cx="50" cy="50" r="42.5" fill="none" stroke={base ? c : "#fff"} strokeOpacity={base ? 0.55 : 0.35} strokeWidth="0.9" strokeDasharray={base ? "1.6 2.2" : undefined} />
      {/* A soft pool behind the lettering, so it reads over the pattern */}
      <ellipse cx="50" cy="56" rx="34" ry="22" fill={`url(#v${uid})`} />
      {/* Glaze highlight */}
      {!base && <ellipse cx="38" cy="22" rx="24" ry="10" fill="#fff" opacity="0.16" transform="rotate(-24 38 22)" />}

      <Mark maker={b.maker} fill={ink} />
      {!base && <text x="50" y="62.2" textAnchor="middle" fill={dark} opacity="0.55" style={word}>{b.word}</text>}
      <text x="50" y="61" textAnchor="middle" fill={ink} style={word}>{b.word}</text>
      <text x="50" y={long ? 75 : 76.5} textAnchor="middle" fill={ink} fillOpacity="0.9" style={sub}>{b.sub}</text>
    </svg>
  );
}
