import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "@/components/Info";
import { PageTitle } from "@/components/PageTitle";
import { getQuestion } from "@/lib/data";
import { ShareSentence } from "@/components/ShareSentence";
import { strange, strangeAnswerHref, strangeKinds, type StrangeKind } from "@/lib/play";

export const metadata: Metadata = { title: "The strangest sentences" };

const TOP = 100;

export default async function StrangePage({ searchParams }: PageProps<"/experiments/strange">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const model = strange.models.find((m) => m.id === one(sp.model));
  const kind = strangeKinds.find((k) => k.id === one(sp.kind));
  const all = strange.sentences;
  const matching = all.filter((s) => (!model || s.model === model.id) && (!kind || s.kind === kind.id));
  const shown = model || kind ? matching : matching.slice(0, TOP);
  const nameOf = (id: string) => strange.models.find((m) => m.id === id)!.name;
  const href = (next: { model?: string | null; kind?: StrangeKind | null }) => {
    const p = new URLSearchParams();
    const m = next.model === undefined ? model?.id : next.model;
    const k = next.kind === undefined ? kind?.id : next.kind;
    if (m) p.set("model", m);
    if (k) p.set("kind", k);
    const s = p.toString();
    return `/experiments/strange${s ? `?${s}` : ""}`;
  };
  const on = "text-ink underline decoration-1 underline-offset-4";
  const off = "text-ink-faint hover:text-ink";
  const count = (f: (s: (typeof all)[number]) => boolean) => all.filter(f).length;

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-[15px] text-ink-soft">
        <Link href="/experiments" className="hover:text-ink">Experiments</Link>
        <span className="text-ink-faint">/</span>
        <span>Strangest sentences</span>
      </nav>
      <PageTitle title="The strangest sentences">
        <p>
          The models wrote 18,000 answers to questions about humans and machines. These are the strangest single
          sentences in them, ranked. Each is quoted exactly as the model wrote it.{" "}
          <Info lines={[
            <>A script cut every answer into sentences and, for each of the nine models, kept the 230 whose words were most unusual for the question they were answering, plus 50 drawn at random: {strange.candidates.toLocaleString("en")} sentences in all.</>,
            <>Claude Fable 5.2 read each model’s 280 sentences without being told the model, and picked up to 30 that a reader would stop on, laugh at or read aloud. That left {all.length}.</>,
            <>Three more Fable readers each scored all {all.length} from 0 to 100, again without model names and each in a different order. The rank is the average of the three scores, and the label on each sentence is the one most of them chose.</>,
            <>Strangeness is a matter of taste, and this is one model’s taste. Base models, which continue a document instead of answering a request, wander furthest and fill the top of the list.</>,
          ]} />
        </p>
      </PageTitle>

      <div className="grid max-w-4xl gap-2 border-y border-line py-4 text-sm">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="label w-14 shrink-0">Model</span>
          <Link href={href({ model: null })} scroll={false} className={model ? off : on}>All</Link>
          {strange.models.map((m) => (
            <Link key={m.id} href={href({ model: m.id })} scroll={false} className={model?.id === m.id ? on : off}>
              {m.name} <span className="num font-mono text-[11px] text-ink-faint">{count((s) => s.model === m.id)}</span>
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="label w-14 shrink-0">Kind</span>
          <Link href={href({ kind: null })} scroll={false} className={kind ? off : on}>All</Link>
          {strangeKinds.map((k) => (
            <Link key={k.id} href={href({ kind: k.id })} scroll={false} className={kind?.id === k.id ? on : off}>
              {k.label} <span className="num font-mono text-[11px] text-ink-faint">{count((s) => s.kind === k.id)}</span>
            </Link>
          ))}
        </div>
      </div>

      <ol className="mt-2 max-w-4xl">
        {shown.map((s) => {
          const q = getQuestion(s.q);
          const big = s.rank <= 10 ? "text-[1.55rem] sm:text-[1.9rem] leading-[1.28]" : s.rank <= 40 ? "text-[1.3rem] sm:text-[1.45rem] leading-[1.35]" : "text-[1.12rem] leading-[1.45]";
          return (
            <li key={s.rank} className="grid grid-cols-[2.6rem_1fr] gap-x-2 border-b border-line py-6 sm:grid-cols-[4rem_1fr]">
              <Link href={`/experiments/strange/${s.rank}`} className="font-pixel pt-1 text-[16px] leading-none text-ink-faint hover:text-ink sm:text-[24px]">{s.rank}</Link>
              <div>
                <p className={`font-serif ${big}`}>{s.text}</p>
                <p className="mt-3 text-[13px] leading-relaxed text-ink-faint">
                  <Link href={strangeAnswerHref(s, q?.slug ?? s.q.toLowerCase())} className="text-ink-soft hover:text-ink hover:underline">{nameOf(s.model)}</Link>
                  {s.mode === "survey" ? ", asked what people have argued about: " : ", asked: "}
                  {q?.question}
                  <span className="mt-1 block">
                    <span className="label">{strangeKinds.find((k) => k.id === s.kind)!.label}</span>
                    <span className="num ml-3 font-mono text-[12px]" data-tip="The average of three readers’ scores for strangeness, from 0 to 100.">{s.score.toFixed(1)}</span>
                    <ShareSentence text={s.text} who={nameOf(s.model)} path={`/experiments/strange/${s.rank}`} />
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
      {shown.length === 0 && <p className="mt-8 text-ink-soft">No sentence fits both choices.</p>}
      {!model && !kind && (
        <p className="mt-6 max-w-4xl text-[15px] text-ink-soft">
          These are the top {TOP} of {all.length}. Choose a model or a kind above to see the rest.
        </p>
      )}
    </>
  );
}
