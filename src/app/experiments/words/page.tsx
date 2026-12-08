import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "@/components/Info";
import { PageTitle } from "@/components/PageTitle";
import { talkieWithSources, words, type CloudWord } from "@/lib/play";

export const metadata: Metadata = { title: "Old words, new words" };

const SIZE = ["", "text-[15px]", "text-[19px]", "text-[25px]", "text-[34px]", "text-[46px] sm:text-[56px]"];
const rate = (n: number) => (n >= 10 ? Math.round(n).toLocaleString("en") : n.toFixed(1).replace(/\.0$/, ""));
const byWord = <T extends { word: string }>(xs: T[]) => xs.slice().sort((a, b) => a.word.localeCompare(b.word));

/** Words in alphabetical order, each set at one of five sizes. A small letter marks where each initial begins. */
function Cloud({ list, face, marked, align }: { list: CloudWord[]; face: string; marked: (w: CloudWord) => boolean; align: "left" | "right" }) {
  const sorted = byWord(list);
  return (
    <p className={`flex flex-wrap items-baseline gap-x-[0.7em] gap-y-1 leading-[1.05] ${align === "right" ? "lg:justify-end lg:text-right" : ""} ${face}`}>
      {sorted.map((w, i) => {
        const initial = w.word[0];
        const first = i === 0 || sorted[i - 1].word[0] !== initial;
        return (
          <span key={w.word} className="inline-flex items-baseline gap-[0.7em]">
            {first && <span aria-hidden className="label !text-[10px] text-ink-faint">{initial}</span>}
            <span
              tabIndex={0}
              data-tip-title={w.word}
              data-tip={`Uses per 100,000 words: period sources ${rate(w.sources)}, Talkie 1930 ${rate(w.talkie)}, present-day models ${rate(w.modern)}. ${w.example}`}
              className={`${SIZE[w.size]} cursor-default ${w.size >= 4 ? "font-medium tracking-[-0.02em]" : ""} ${marked(w) ? "underline decoration-ink-faint decoration-1 underline-offset-[0.18em]" : ""}`}
            >
              {w.word}
            </span>
          </span>
        );
      })}
    </p>
  );
}

export default function WordsPage() {
  const c = words.counts;
  const lost = words.old.filter((w) => !talkieWithSources(w)).length;
  const early = words.new.filter((w) => !talkieWithSources(w)).length;
  const k = (n: number) => `${Math.round(n / 1000).toLocaleString("en")},000`;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[15px] text-ink-soft">
        <Link href="/experiments" className="hover:text-ink">Experiments</Link>
        <span className="text-ink-faint">/</span>
        <span>Words</span>
      </nav>
      <PageTitle title="Old words, new words">
        <p>
          On the left are the 150 words that writers between 1600 and 1950 used most beyond present-day models, when
          both wrote about the same questions. On the right are the 150 words the models use most beyond the
          writers. Bigger type means a bigger difference. Point at a word to see the counts and an example.{" "}
          <Info lines={[
            <>The period text is the {c.passages} passages quoted on this site that were written in English, by {c.authors} authors. The present-day text is every answer by {words.modern.slice(0, -1).join(", ")} and {words.modern.at(-1)}.</>,
            <>Words are ranked by a standard measure of how lopsided their use is between two bodies of text (log-odds with a prior, Monroe, Colaresi and Quinn 2008). Grammatical words such as “the” and “which”, and words in the wording of the questions, are left out. A period word must be used by at least three authors.</>,
            <>The period text is small: about {k(c.sources)} counted words against {k(c.modern)} from the models. A word’s place here can turn on a few passages.</>,
          ]} />
        </p>
      </PageTitle>

      <div className="grid gap-x-12 gap-y-12 lg:grid-cols-2">
        <section className="lg:border-r lg:border-line lg:pr-12">
          <h2 className="label mb-1 lg:text-right">Writers, 1600–1950</h2>
          <p className="mb-6 text-[13px] text-ink-faint lg:text-right">
            Underlined: the {lost} words Talkie 1930 has dropped too.
          </p>
          <Cloud list={words.old} face="font-serif text-period" marked={(w) => !talkieWithSources(w)} align="right" />
        </section>
        <section>
          <h2 className="label mb-1">Present-day models</h2>
          <p className="mb-6 text-[13px] text-ink-faint">Underlined: the {early} words Talkie 1930 already uses.</p>
          <Cloud list={words.new} face="text-modern" marked={(w) => !talkieWithSources(w)} align="left" />
        </section>
      </div>
      <p className="mt-10 max-w-3xl text-[15px] leading-relaxed text-ink-soft">
        Talkie 1930 is a language model trained only on text published before 1931. A word is underlined when
        Talkie’s rate of use is nearer to the other column’s than to its own: an old word it uses as rarely as
        present-day models do, or a new word it uses as often as they do.
      </p>

      <h2 className="font-pixel mt-16 text-[24px] leading-none">Each model’s own words</h2>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-ink-soft">
        The 36 words each model uses most beyond the other eight, by the same measure, across all its answers.
      </p>
      <div className="mt-8 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {words.models.map((m) => (
          <section key={m.id} className="border-t border-rule pt-3">
            <h3 className="label mb-3">{m.name}</h3>
            <p className="flex flex-wrap items-baseline gap-x-[0.6em] gap-y-0.5 leading-[1.15]">
              {byWord(m.words).map((w) => (
                <span
                  key={w.word}
                  tabIndex={0}
                  data-tip-title={w.word}
                  data-tip={`${w.n.toLocaleString("en")} uses. ${w.example}`}
                  className={`cursor-default ${w.size === 3 ? "text-[28px] font-medium tracking-[-0.02em]" : w.size === 2 ? "text-[19px]" : "text-[14px] text-ink-soft"}`}
                >
                  {w.word}
                </span>
              ))}
            </p>
          </section>
        ))}
      </div>
    </>
  );
}
