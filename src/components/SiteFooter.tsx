import Link from "next/link";
import modelsFile from "@data/models.json";
import { CopyCite } from "@/components/CopyCite";
import { Wordmark } from "@/components/Wordmark";
import { FooterSentence } from "@/components/FooterSentence";
import { dataMeta, getQuestion, themesMeta, works } from "@/lib/data";
import { shortStrange, strangeAnswerHref, strangeModelName } from "@/lib/play";

// The footer is dark in both colour themes. Its colours are fixed rather than
// theme tokens, taken from the dark palette in globals.css.

const CITATION =
  "Breen, Benjamin, and Nathan Davies. Humanity’s First Exam. 2026. https://humanitys-first-exam.vercel.app.";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function dataDate() {
  const latest = [dataMeta.date, themesMeta.date, modelsFile.date].filter(Boolean).sort().at(-1)!;
  const [y, m, d] = latest.split("-").map(Number);
  return `${d} ${months[m - 1]} ${y}`;
}

// Works in the sources per decade, 1600–1949: one bar each, taller and brighter for more works.
function decades() {
  const counts = Array.from({ length: 35 }, () => 0);
  for (const w of works) {
    const y = typeof w.year === "number" ? w.year : Number.parseInt(String(w.year ?? ""));
    if (y >= 1600 && y < 1950) counts[Math.floor((y - 1600) / 10)]++;
  }
  const max = Math.max(...counts);
  return counts.map((n, i) => ({ decade: 1600 + i * 10, n, share: n / max }));
}

const link = "text-[#aeada7] hover:text-[#e8e7e2]";

export function SiteFooter() {
  const cells = decades();
  const total = cells.reduce((a, c) => a + c.n, 0);
  const picks = shortStrange.map((s) => ({
    text: s.text,
    who: strangeModelName(s.model),
    href: strangeAnswerHref(s, getQuestion(s.q)?.slug ?? s.q.toLowerCase()),
  }));
  return (
    <footer className="site-footer border-t border-[#26282d] bg-[#0d0e10] text-[#e8e7e2]">
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-10 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-x-12 gap-y-8">
          <div>
            <Link href="/" className="font-pixel text-[24px] leading-none text-[#e8e7e2]">
              <Wordmark />
            </Link>
            <p className="mt-4 max-w-[26rem] text-[14px] leading-relaxed text-[#aeada7]">
              By{" "}
              <a href="https://benjaminpbreen.com" className="underline decoration-[#55575e] underline-offset-4 hover:text-[#e8e7e2]">Benjamin Breen</a>{" "}
              and{" "}
              <a href="https://www.linkedin.com/in/nathan-cl-davies" className="underline decoration-[#55575e] underline-offset-4 hover:text-[#e8e7e2]">Nathan Davies</a>.
              Funded by a 2026{" "}
              <a href="https://blog.cosmos-institute.org/p/announcing-80-new-cosmos-grantees" className="underline decoration-[#55575e] underline-offset-4 hover:text-[#e8e7e2]">Cosmos Institute grant</a>.
            </p>
          </div>

          <figure className="m-0 w-full max-w-[27rem]">
            <div className="flex items-end" role="img" aria-label={`${total} works in the sources by decade, 1600 to 1950`}>
              <div className="flex flex-1 items-end gap-[2px] sm:gap-[3px]">
                {cells.map((c) => (
                  <span
                    key={c.decade}
                    title={`${c.decade}s: ${c.n} ${c.n === 1 ? "work" : "works"}`}
                    className="footer-cell flex-1 rounded-[1px]"
                    style={{
                      height: c.n ? 4 + Math.round(36 * c.share) : 2,
                      background: c.n ? `rgba(232, 231, 226, ${0.3 + 0.7 * c.share})` : "#2a2c31",
                    }}
                  />
                ))}
              </div>
              <span className="flex w-12 shrink-0 items-end justify-end gap-2" aria-hidden>
                <span className="mb-[3px] h-px flex-1 border-t border-dotted border-[#55575e] ml-2" />
                <span title="2026: the models are asked" className="footer-cell size-[8px] rounded-full bg-[#e3907f]" />
              </span>
            </div>
            <figcaption className="mt-2 flex font-mono text-[11px] text-[#77777c]">
              <span className="flex flex-1 justify-between">
                <span>1600</span>
                <span>1950</span>
              </span>
              <span className="w-12 shrink-0 text-right text-[#e3907f]">2026</span>
            </figcaption>
          </figure>
        </div>

        <div className="mt-10 flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3 border-t border-[#26282d] pt-5 text-[14px]">
          <nav className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/method" className={link}>Method</Link>
            <Link href="/about" className={link}>About</Link>
            <Link href="/experiments" className={link}>Experiments</Link>
            <a href="https://github.com/benjaminbreen/HumanitysFirstExam" className={link}>Code on GitHub</a>
          </nav>
          <span className="font-mono text-[12px] text-[#77777c]">Data updated {dataDate()}</span>
        </div>
        <div className="mt-4">
          <CopyCite text={CITATION} />
        </div>
        <FooterSentence picks={picks} />
      </div>
    </footer>
  );
}
