import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareSentence } from "@/components/ShareSentence";
import { getQuestion } from "@/lib/data";
import { getStrange, strange, strangeAnswerHref, strangeKindLabel, strangeModelName } from "@/lib/play";

// One of the strangest sentences on its own page, so it can be shared with its own card.

export function generateStaticParams() {
  return strange.sentences.map((s) => ({ rank: String(s.rank) }));
}

export async function generateMetadata({ params }: PageProps<"/experiments/strange/[rank]">): Promise<Metadata> {
  const s = getStrange(Number((await params).rank));
  if (!s) return {};
  const title = `“${s.text}”`;
  const description = `${strangeModelName(s.model)}, in an answer to a question about humans and machines. Humanity’s First Exam sets the answers of language models against what people wrote from 1600 to 1950.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function StrangeOne({ params }: PageProps<"/experiments/strange/[rank]">) {
  const s = getStrange(Number((await params).rank));
  const q = s && getQuestion(s.q);
  if (!s || !q) notFound();
  const prev = getStrange(s.rank - 1);
  const next = getStrange(s.rank + 1);
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[15px] text-ink-soft">
        <Link href="/experiments" className="hover:text-ink">Experiments</Link>
        <span className="text-ink-faint">/</span>
        <Link href="/experiments/strange" className="hover:text-ink">Strangest sentences</Link>
        <span className="text-ink-faint">/</span>
        <span className="num font-mono text-[13px]">{s.rank}</span>
      </nav>
      <div className="max-w-4xl border-y border-line py-10">
        <p className="font-serif text-[1.8rem] leading-[1.3] sm:text-[2.3rem]">{s.text}</p>
        <p className="mt-5 text-[14px] leading-relaxed text-ink-faint">
          <span className="text-ink-soft">{strangeModelName(s.model)}</span>
          {s.mode === "survey" ? ", asked what people have argued about: " : ", asked: "}
          {q.question}
        </p>
        <p className="mt-2">
          <span className="label">{strangeKindLabel(s.kind)}</span>
          <span className="num ml-3 font-mono text-[12px] text-ink-faint" data-tip="The average of three readers’ scores for strangeness, from 0 to 100.">{s.score.toFixed(1)}</span>
          <ShareSentence text={s.text} who={strangeModelName(s.model)} path={`/experiments/strange/${s.rank}`} />
        </p>
        <p className="mt-6 text-[15px]">
          <Link href={strangeAnswerHref(s, q.slug)} className="text-modern hover:underline hover:underline-offset-4">Read the whole answer</Link>
        </p>
      </div>
      <p className="mt-6 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
        This sentence is number {s.rank} of {strange.sentences.length} picked from 18,000 answers that nine language models
        gave to questions about humans and machines. Humanity’s First Exam sets those answers against what people wrote on
        the same questions between 1600 and 1950. <Link href="/" className="text-modern hover:underline hover:underline-offset-4">About the project</Link>
      </p>
      <nav className="mt-8 flex max-w-4xl justify-between font-mono text-[13px] text-ink-faint">
        {prev ? <Link href={`/experiments/strange/${prev.rank}`} className="hover:text-ink">← {prev.rank}</Link> : <span />}
        <Link href="/experiments/strange" className="hover:text-ink">All</Link>
        {next ? <Link href={`/experiments/strange/${next.rank}`} className="hover:text-ink">{next.rank} →</Link> : <span />}
      </nav>
    </>
  );
}
