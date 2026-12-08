import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getQuestion } from "@/lib/data";
import { getStrange, strange, strangeKindLabel, strangeModelName } from "@/lib/play";

// The card shown when one of the strangest sentences is shared (X, WhatsApp, Messages).

export const alt = "A sentence written by a language model, from Humanity's First Exam.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return strange.sentences.map((s) => ({ rank: String(s.rank) }));
}

export default async function Image({ params }: { params: Promise<{ rank: string }> }) {
  const s = getStrange(Number((await params).rank))!;
  const q = getQuestion(s.q)!;
  const font = (f: string) => readFile(join(process.cwd(), "assets/fonts", f));
  const [pixel, sans, serif] = await Promise.all([
    font("Silkscreen-Regular.ttf"),
    font("InstrumentSans.ttf"),
    font("Newsreader-Italic.ttf"),
  ]);
  const n = s.text.length;
  const fontSize = n < 70 ? 64 : n < 120 ? 54 : n < 180 ? 44 : n < 240 ? 38 : 33;
  const asked = s.mode === "survey" ? "asked what people have argued about" : "asked";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#131417",
          color: "#e8e7e2",
          padding: "56px 72px 44px",
          fontFamily: "Instrument Sans",
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", gap: 20, fontFamily: "Silkscreen", fontSize: 26, color: "#77777c" }}>
          <span>{s.rank}</span>
          <span style={{ fontFamily: "Instrument Sans", fontSize: 18, letterSpacing: "0.14em", textTransform: "uppercase" }}>
            {strangeKindLabel(s.kind)}
          </span>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center" }}>
          <div style={{ fontFamily: "Newsreader", fontStyle: "italic", fontSize, lineHeight: 1.22, letterSpacing: "-0.01em" }}>
            {s.text}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 22, lineHeight: 1.35, color: "#8f8f95", marginBottom: 28 }}>
          <div style={{ display: "flex", color: "#e8e7e2", fontSize: 24 }}>{strangeModelName(s.model)}, {asked}:</div>
          <div style={{ display: "flex", marginTop: 4 }}>{q.question}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 28, borderTop: "1px solid #2f3136", paddingTop: 22 }}>
          <div style={{ display: "flex", fontFamily: "Silkscreen", fontSize: 22, color: "#e3907f", whiteSpace: "nowrap", flexShrink: 0 }}>
            Humanity&rsquo;s First Exam
          </div>
          <div style={{ display: "flex", flex: 1, fontSize: 17, lineHeight: 1.35, color: "#77777c" }}>
            One of the {strange.sentences.length} strangest sentences in 18,000 answers by nine AI models to questions about humans and
            machines, set against what people wrote from 1600 to 1950.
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
