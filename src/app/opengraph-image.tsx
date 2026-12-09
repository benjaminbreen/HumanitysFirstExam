import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gridKinds } from "@/components/PassageGrid";

// The preview shown when a link to the site is shared (Slack, social media).
// The squares on the right are the home page's passage grid, drawn from the data.

export const alt =
  "Humanity's First Exam: one square per passage from sources dated 1600–1950, coloured by which language models give that position.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const COLOUR: Record<string, string> = {
  both: "#2450c8",
  fonly: "#93a6e8",
  talkie: "#c2366b",
  other: "#0f9d80",
  none: "#e8a514",
  empty: "#ececea",
};

// Labels as on the home page grid.
const LEGEND = [
  ["both", "Frontier and Talkie 1930"],
  ["fonly", "Frontier, not Talkie 1930"],
  ["talkie", "Talkie 1930, not frontier"],
  ["other", "Only Qwen or Talkie web"],
  ["none", "No model"],
  ["empty", "Question not asked yet"],
] as const;

export default async function Image() {
  const font = (f: string) => readFile(join(process.cwd(), "assets/fonts", f));
  const [pixel, sans, serif] = await Promise.all([
    font("Silkscreen-Regular.ttf"),
    font("InstrumentSans.ttf"),
    font("Newsreader-Italic.ttf"),
  ]);

  const kinds = gridKinds();
  // Fit the squares into the right-hand panel.
  const W = 440;
  const H = 380;
  const gap = 3;
  let cell = 4;
  for (let s = 30; s >= 4; s--) {
    const cols = Math.floor((W + gap) / (s + gap));
    const rows = Math.ceil(kinds.length / cols);
    if (rows * (s + gap) - gap <= H) {
      cell = s;
      break;
    }
  }
  const cols = Math.floor((W + gap) / (cell + gap));
  const gridW = cols * (cell + gap) - gap;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#ffffff",
          color: "#121212",
          padding: "64px 72px",
          fontFamily: "Instrument Sans",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 64 }}>
          <div
            style={{
              fontFamily: "Silkscreen",
              fontSize: 48,
              lineHeight: 1.05,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Humanity&rsquo;s</span>
            <span>First Exam</span>
          </div>
          <div style={{ height: 2, width: 96, background: "#8a2d22", marginTop: 36, marginBottom: 36 }} />
          <div style={{ fontSize: 40, lineHeight: 1.18, letterSpacing: "-0.02em", fontWeight: 500 }}>
            How can we measure the epistemological range of AI against humanity&rsquo;s past?
          </div>
          <div
            style={{
              marginTop: "auto",
              fontFamily: "Newsreader",
              fontStyle: "italic",
              fontSize: 26,
              lineHeight: 1.3,
              color: "#55555c",
            }}
          >
            Answers from sources dated 1600–1950, set against the answers of language models.
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: W, justifyContent: "center" }}>
          <div style={{ display: "flex", flexWrap: "wrap", width: gridW, gap }}>
            {kinds.map((k, i) => (
              <div
                key={i}
                style={{ width: cell, height: cell, borderRadius: Math.max(1, cell / 8), background: COLOUR[k] }}
              />
            ))}
          </div>
          <div style={{ fontSize: 15, color: "#8c8c93", marginTop: 18, marginBottom: 8 }}>
            Each square is a passage. Which models give its position:
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", rowGap: 6, fontSize: 16, color: "#55555c" }}>
            {LEGEND.map(([k, label]) => (
              <div key={k} style={{ display: "flex", alignItems: "center", gap: 8, width: "50%" }}>
                <div style={{ width: 12, height: 12, borderRadius: 2, background: COLOUR[k] }} />
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Silkscreen", data: pixel, weight: 400, style: "normal" },
        { name: "Instrument Sans", data: sans, weight: 500, style: "normal" },
        { name: "Newsreader", data: serif, weight: 400, style: "italic" },
      ],
    },
  );
}
