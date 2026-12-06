import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getQuestion } from "@/lib/data";
import { asked, resultsFor, rowLabel, sorter, type Mode } from "@/lib/results";

// Every model answer to one question, in full, with the row the sorter put it in.
// Filters are in the URL: ?prompt=survey, ?model=<id>, ?row=<position, group, outside or unusable>.

type Answer = { m: string; mode: Mode; n: number; keys: string[]; gist: string | null; text: string };

export async function generateMetadata({ params }: PageProps<"/questions/[slug]/answers">): Promise<Metadata> {
  const q = getQuestion((await params).slug);
  return q ? { title: `${q.id}: all model answers` } : {};
}

export default async function AnswersPage({ params, searchParams }: PageProps<"/questions/[slug]/answers">) {
  const q = getQuestion((await params).slug);
  const results = q && resultsFor(q.id);
  if (!q || !results) notFound();
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const mode: Mode = one(sp.prompt) === "survey" ? "survey" : "defend";
  const model = one(sp.model);
  const row = one(sp.row);
  const every = ((await import(`@data/answers/${q.id}.json`)).default as Answer[]).filter((a) => a.mode === mode);
  const shown = every.filter((a) => (!model || a.m === model) && (!row || a.keys.includes(row)));
  const models = asked(results);
  const href = (next: { prompt?: Mode; model?: string | null; row?: string | null }) => {
    const p = new URLSearchParams();
    if ((next.prompt ?? mode) === "survey") p.set("prompt", "survey");
    const m = next.model === undefined ? model : next.model;
    const r = next.row === undefined ? row : next.row;
    if (m) p.set("model", m);
    if (r) p.set("row", r);
    const s = p.toString();
    return `/questions/${q.slug}/answers${s ? `?${s}` : ""}`;
  };
  const on = "text-ink underline decoration-1 underline-offset-4";
  const off = "text-ink-faint hover:text-ink";

  return (
    <article>
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[15px] text-ink-soft">
        <Link href="/" className="hover:text-ink">Themes</Link>
        <span className="text-ink-faint">/</span>
        <Link href={`/questions/${q.slug}${mode === "survey" ? "?prompt=survey" : ""}`} className="num font-mono text-[13px] hover:text-ink">{q.id}</Link>
        <span className="text-ink-faint">/</span>
        <span>All answers</span>
      </nav>
      <h1 className="mt-5 max-w-3xl text-[1.9rem] leading-[1.1] font-semibold tracking-[-0.03em]">{q.question}</h1>
      <p className="mt-4 max-w-[44rem] text-[15px] leading-relaxed text-ink-soft">
        {mode === "defend"
          ? "Every answer the models gave when asked for their own view, in full, with the position the sorter put it in."
          : "Every answer the models gave when asked to describe the arguments people have made, in full, with the positions the sorter found in it."}
        <span className="mt-1 block font-mono text-[12px] text-provisional">Pilot. Sorted by one AI model ({sorter}). The answers are unedited.</span>
      </p>

      <div className="mt-7 grid gap-2 border-y border-line py-4 text-sm">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="label">Prompt</span>
          <Link href={href({ prompt: "defend", row: null })} className={mode === "defend" ? on : off}>Own view</Link>
          <Link href={href({ prompt: "survey", row: null })} className={mode === "survey" ? on : off}>Survey</Link>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="label">Model</span>
          <Link href={href({ model: null })} className={model ? off : on}>All</Link>
          {models.map((m) => (
            <Link key={m.id} href={href({ model: m.id })} className={model === m.id ? on : off}>{m.name}</Link>
          ))}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="label">Showing</span>
          <span>{row ? rowLabel(results, row) : "All answers"}</span>
          {row && <Link href={href({ row: null })} className="text-modern hover:underline hover:underline-offset-4">Show all</Link>}
          <span className="num font-mono text-[12px] text-ink-faint">{shown.length} of {every.length}</span>
        </div>
      </div>

      {models.filter((m) => !model || m.id === model).map((m) => {
        const mine = shown.filter((a) => a.m === m.id).sort((a, b) => a.n - b.n);
        if (!mine.length) return null;
        return (
          <section key={m.id} className="mt-12">
            <h2 className="mb-2 border-b border-rule pb-2 text-[1.15rem] font-medium">
              {m.name} <span className="num ml-2 font-mono text-[12px] text-ink-faint">{mine.length} answer{mine.length > 1 ? "s" : ""}</span>
            </h2>
            {mine.map((a) => (
              <div key={a.n} className="max-w-[46rem] border-b border-line py-5">
                <p className="font-mono text-[11.5px] text-ink-soft">
                  <span className="font-medium text-ink">Answer {a.n}</span>
                  {a.keys.map((k) => (
                    <Link key={k} href={href({ row: k })} className="ml-3 hover:text-ink hover:underline hover:underline-offset-4">{rowLabel(results, k)}</Link>
                  ))}
                </p>
                {a.gist && <p className="mt-1 text-[13.5px] text-ink-soft italic">{a.gist}</p>}
                <p className="mt-2 font-mono text-[12.5px] leading-relaxed whitespace-pre-line">{a.text}</p>
              </div>
            ))}
          </section>
        );
      })}
      {!shown.length && <p className="mt-10 text-ink-soft">No answers match.</p>}
    </article>
  );
}
