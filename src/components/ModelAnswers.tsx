import Link from "next/link";
import { AnswerFlow } from "@/components/AnswerFlow";
import { AuthorName, WorkTitle } from "@/components/Names";
import { Pie, pieSummary } from "@/components/Pie";
import {
  clusterer,
  partColor,
  asked,
  groupRows,
  resultModels,
  relationText,
  shownGroups,
  split,
  type Dir,
  type Example,
  type Mode,
  type QuestionResult,
} from "@/lib/results";

// The model answers to one pilot question: one column per model, one row per
// position in the key, then the answers outside the key. Each cell holds a dot
// whose area is the share of that model's answers. A row opens to show the
// position's claim and source, and one answer from each model that gave it.

// --n, set on the outer element, is the number of models asked this question.
const cols = "grid grid-cols-[repeat(var(--n),minmax(0,1fr))] lg:grid-cols-[minmax(0,1fr)_4.5rem_repeat(var(--n),4.1rem)]";
const ABBR: Record<string, string> = {
  "talkie-1930-13b-base": "T30b", "talkie-1930-13b-chat": "T30c", "talkie-web-13b-base": "Tweb",
  "claude-opus-5-5": "Opus", "claude-fable-5-2": "Fable", "gpt-6.2-sol": "Sol", "gpt-6.2-astra": "Astra", "gemini-4-neon": "Neon", "qwen3.5-9b-base": "Qwb", "qwen3.5-9b-chat": "Qwc",
};
const MAXR = 12;

function Dot({ share, color, ring }: { share: number; color: string; ring?: boolean }) {
  const r = Math.max(2.5, Math.sqrt(share) * MAXR);
  return (
    <svg width={2 * MAXR} height={2 * MAXR} viewBox={`${-MAXR} ${-MAXR} ${2 * MAXR} ${2 * MAXR}`} aria-hidden className="block shrink-0">
      <circle r={ring ? r - 0.5 : r} fill={color} stroke={ring ? "var(--ink-faint)" : undefined} strokeWidth={ring ? 1 : undefined} />
    </svg>
  );
}

function Answer({ name, e, gist }: { name: string; e: Example; gist?: boolean }) {
  return (
    <div className="mb-5 last:mb-0">
      <p className="font-mono text-[11.5px] text-ink-soft">
        <span className="font-medium text-ink">{name}</span> · answer {e.n}
      </p>
      {gist && e.gist && <p className="mt-0.5 text-[13.5px] text-ink-soft italic">{e.gist}</p>}
      <p className="mt-1 font-mono text-[12.5px] leading-relaxed whitespace-pre-line">{e.text}</p>
    </div>
  );
}

function Quote({ p }: { p: QuestionResult["positions"][number]["passages"][number] }) {
  const long = p.text.length > 520;
  const head = long ? p.text.slice(0, 480).replace(/\s+\S*$/, "") : p.text;
  return (
    <blockquote className="mt-5 border-l-2 border-period pl-4">
      <p className="font-serif text-[16.5px] leading-relaxed">
        &ldquo;{head}{long ? " …" : ""}&rdquo;
      </p>
      {long && (
        <details className="mt-1">
          <summary className="cursor-pointer list-none font-mono text-[11.5px] text-modern [&::-webkit-details-marker]:hidden">Full passage</summary>
          <p className="mt-2 font-serif text-[16.5px] leading-relaxed">&ldquo;{p.text}&rdquo;</p>
        </details>
      )}
      <cite className="mt-1.5 block font-mono text-[12px] text-ink-soft not-italic">
        <AuthorName name={p.author} />, <WorkTitle author={p.author} title={p.title} />, {p.year}
      </cite>
    </blockquote>
  );
}

function Row({
  q, mode, k, label, tag, color, passages, sub, children,
}: {
  q: QuestionResult; mode: Mode; k: string; label: string; tag?: string; color: string; passages?: number; sub?: boolean; children: React.ReactNode;
}) {
  const res = q.modes[mode];
  const total = asked(q).reduce((s, m) => s + (res[m.id]?.counts[k] ?? 0), 0);
  return (
    <details className="group border-b border-line">
      <summary className={`${cols} cursor-pointer list-none py-2.5 transition-colors hover:bg-surface group-open:bg-surface [&::-webkit-details-marker]:hidden`}>
        <span className={`col-span-full flex items-baseline gap-2.5 pb-2 lg:col-span-1 lg:pr-4 lg:pb-0 ${sub ? "pl-5 text-[14px] text-ink-soft" : "text-[15px]"} ${total ? "" : "text-ink-soft"}`}>
          <span aria-hidden className="w-2.5 shrink-0 font-mono text-[11px] text-ink-faint group-open:text-ink">
            <span className="group-open:hidden">+</span><span className="hidden group-open:inline">–</span>
          </span>
          <span className="leading-snug">
            {label}
            {tag && <span className="ml-2 font-mono text-[10.5px] text-ink-faint">{tag}</span>}
          </span>
        </span>
        <span className="num hidden items-center justify-end pr-4 font-mono text-[11.5px] text-ink-faint lg:flex">{passages ?? ""}</span>
        {asked(q).map((m) => {
          const r = res[m.id];
          const c = r?.counts[k] ?? 0;
          return (
            <span key={m.id} className="flex items-center justify-center gap-1" title={c ? `${m.name}: ${c} of ${r.n} answers` : `${m.name}: none`}>
              {c ? (
                <>
                  <Dot share={c / r.n} color={color} ring={k === "unusable"} />
                  <span className="num min-w-[1.1rem] font-mono text-[10.5px] text-ink-soft">{c}</span>
                </>
              ) : (
                <span aria-hidden className="block size-[3px] rounded-full bg-ink-faint opacity-50" />
              )}
            </span>
          );
        })}
      </summary>
      <div className="grid gap-x-10 gap-y-8 border-t border-line px-1 pt-5 pb-8 lg:grid-cols-2 lg:pl-5">{children}</div>
    </details>
  );
}

function Examples({ q, mode, k, gist, all }: { q: QuestionResult; mode: Mode; k: string; gist?: boolean; all: (row?: string) => string }) {
  const total = asked(q).reduce((s, m) => s + (q.modes[mode][m.id]?.counts[k] ?? 0), 0);
  const picks = asked(q).flatMap((m) => (q.modes[mode][m.id]?.examples[k] ?? []).slice(0, 1).map((e) => ({ m, e })));
  return (
    <div>
      <h4 className="label mb-3 text-[10.5px] text-ink-faint">One answer from each model that gave it</h4>
      {picks.length ? picks.map(({ m, e }) => <Answer key={m.id} name={m.name} e={e} gist={gist} />) : <p className="text-[13.5px] text-ink-faint">No model gave this answer.</p>}
      {total > picks.length && (
        <p className="mt-5 text-[14px]">
          <Link href={all(k)} className="text-modern hover:underline hover:underline-offset-4">Read all {total} answers →</Link>
        </p>
      )}
    </div>
  );
}

function Toggle({ mode, href }: { mode: Mode; href: (m: Mode) => string }) {
  return (
    <div role="group" aria-label="Prompt" className="flex items-baseline gap-x-3 text-sm">
      <span className="label">Prompt</span>
      {(["defend", "survey"] as const).map((m) => (
        <Link key={m} href={href(m)} scroll={false} aria-current={m === mode ? "true" : undefined}
          className={m === mode ? "-my-2 py-2 text-ink underline decoration-1 underline-offset-4" : "-my-2 py-2 text-ink-faint hover:text-ink"}>
          {m === "defend" ? "Own view" : "Survey"}
        </Link>
      ))}
    </div>
  );
}

export function ModelAnswers({ q, mode, href, all }: { q: QuestionResult; mode: Mode; href: (m: Mode) => string; all: (row?: string) => string }) {
  const res = q.modes[mode];
  const groups = shownGroups(q, mode);
  const hidden = q.outsideGroups.length - groups.length;
  const modelGroups = [...new Set(asked(q).map((m) => m.group))];

  return (
    <div style={{ "--n": asked(q).length } as React.CSSProperties}>
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-3">
        <p className="max-w-[40rem] text-[15px] leading-relaxed text-ink-soft">
          {mode === "defend"
            ? "Each model gave its own answer 50 times. Each line runs from a model to a position its answers took, as thick as their share."
            : "Each model described the arguments people have made, 50 times. One answer can describe several positions, so the dots show the share of answers that mention each."}
        </p>
        <div className="grid gap-2 text-sm">
          <Toggle mode={mode} href={href} />
          <Link href={all()} className="text-modern hover:underline hover:underline-offset-4">Read every answer →</Link>
        </div>
      </div>

      {mode === "defend" && (
        <div className="mt-8 mb-12">
          <AnswerFlow q={q} id="flow" />
        </div>
      )}

      <div className="mt-8">
        <div className={`${cols} hidden lg:grid`}>
          <span />
          <span />
          {modelGroups.map((g) => (
            <span key={g} style={{ gridColumn: `span ${asked(q).filter((m) => m.group === g).length}` }}
              className="label mx-2 mb-2 border-b border-line pb-1.5 text-center text-[10.5px] text-ink-faint">{g}</span>
          ))}
        </div>
        <div className={`${cols} sticky top-0 z-10 items-end bg-bg pt-2 pb-2.5`}>
          <span className="label hidden lg:block">Position</span>
          <span className="label hidden pr-4 text-right lg:block">Passages</span>
          {asked(q).map((m) => (
            <span key={m.id} title={m.note || m.name} className="text-center font-mono text-[11px] leading-tight text-ink-soft lg:text-[11.5px]">
              <span className="lg:hidden">{ABBR[m.id]}</span>
              <span className="hidden lg:inline">{m.head}</span>
              <span className="block text-[10.5px] text-ink-faint">
                <span className="lg:hidden">{m.sub.includes("†") ? "†" : " "}</span>
                <span className="hidden lg:inline">{m.sub}</span>
              </span>
            </span>
          ))}
        </div>

        <div className={`${cols} border-y border-rule py-3.5`}>
          <span className="hidden self-center text-[13px] text-ink-soft lg:block">
            {mode === "defend" ? "All answers" : "Positions mentioned at least once"}
          </span>
          <span className="hidden lg:block" />
          {asked(q).map((m) => {
            const s = split(q, m.id);
            const used = q.positions.filter((p) => res[m.id]?.counts[p.id]).length;
            return (
              <span key={m.id} className="flex flex-col items-center gap-1.5">
                {mode === "defend" && <Pie parts={s.parts} n={s.n} r={18} name={m.name} summary={pieSummary(s)} />}
                <span className="num font-mono text-[10.5px] whitespace-nowrap text-ink-faint">
                  <b className="font-medium text-ink">{used}</b> of {q.positions.length}
                </span>
              </span>
            );
          })}
        </div>

        {(["yes", "partly", "no", "other"] as Dir[]).map((d) => {
          const ps = q.positions.filter((p) => p.dir === d);
          if (!ps.length) return null;
          return (
            <div key={d}>
              <h3 className="flex items-center gap-2 border-b border-line pt-6 pb-1.5 font-mono text-[11px] tracking-[0.1em] text-ink-soft uppercase">
                <span aria-hidden className="inline-block size-2.5 rounded-full" style={{ background: partColor[d] }} />
                {q.labels[d]}
                <span className="tracking-normal text-ink-faint normal-case">{ps.length} position{ps.length > 1 ? "s" : ""}</span>
              </h3>
              {ps.map((p) => (
                <Row key={p.id} q={q} mode={mode} k={p.id} label={p.short} color={partColor[d]} passages={p.passages.length}>
                  <div>
                    <h4 className="label mb-3 text-[10.5px] text-ink-faint">{p.group}</h4>
                    <p className="text-[16px] leading-snug">{p.claim}</p>
                    <p className="mt-2 text-[14px] text-ink-soft">Reason: {p.reason}</p>
                    {p.passages.slice(0, 2).map((s, i) => <Quote key={i} p={s} />)}
                    {p.passages.length > 2 && (
                      <p className="mt-4 text-[13.5px] text-ink-faint">{p.passages.length - 2} more passage{p.passages.length > 3 ? "s" : ""} in the sources.</p>
                    )}
                  </div>
                  <Examples q={q} mode={mode} k={p.id} all={all} />
                </Row>
              ))}
              {mode === "defend" && groupRows(q, d).map((g) => (
                <Row key={g.id} q={q} mode={mode} k={g.id} label={g.passages?.length ? "For another reason in this group" : "For a reason not in the sources"} tag={groupRows(q, d).length > 1 ? g.label.slice(0, 60).replace(/\s+\S*$/, "") + " …" : undefined} color={partColor[d]} passages={g.passages?.length || undefined} sub>
                  <div>
                    <h4 className="label mb-3 text-[10.5px] text-ink-faint">Fits this group of positions, but none of its reasons</h4>
                    <p className="text-[16px] leading-snug">{g.label}</p>
                    {g.passages?.length ? (
                      <p className="mt-2 text-[14px] text-ink-soft">
                        {g.passages.length > 1 ? "These passages give" : "This passage gives"} the group&rsquo;s answer for a reason that none of its positions states.
                        {resultModels.some((m) => q.modes.defend[m.id]?.counts[g.id]) && " The model answers here were sorted the same way, each with its reason summed up in a line."}
                      </p>
                    ) : (
                      <p className="mt-2 text-[14px] text-ink-soft">
                        The sorter placed these answers in this group and found that none of the group&rsquo;s positions gives their main reason. It summed up each one&rsquo;s reason in a line.
                      </p>
                    )}
                    {g.passages?.slice(0, 2).map((s, i) => <Quote key={i} p={s} />)}
                    {(g.passages?.length ?? 0) > 2 && (
                      <p className="mt-4 text-[13.5px] text-ink-faint">{g.passages!.length - 2} more passage{g.passages!.length > 3 ? "s" : ""} in the sources.</p>
                    )}
                  </div>
                  <Examples q={q} mode={mode} k={g.id} gist all={all} />
                </Row>
              ))}
            </div>
          );
        })}

        <h3 className="border-b border-line pt-6 pb-1.5 font-mono text-[11px] tracking-[0.1em] text-ink-soft uppercase">Not in the sources</h3>
        <Row q={q} mode={mode} k="outside" label="Outside the sources" color={partColor.outside}>
          <div>
            <p className="text-[16px] leading-snug">
              {mode === "defend"
                ? "Answers that address the question but fit none of the groups of positions found in the sources. The sorter summed up each one's argument in a line."
                : "Answers that describe at least one argument matching none of the positions found in the sources."}
            </p>
            {groups.length > 0 && (
              <p className="mt-2 text-[14px] text-ink-soft">
                The rows below group these arguments. The groups were made by {clusterer} from the sorter&rsquo;s summaries and are not part of the position key.
              </p>
            )}
          </div>
          <Examples q={q} mode={mode} k="outside" gist={mode === "defend"} all={all} />
        </Row>
        {groups.map((g) => (
          <Row key={g.key} q={q} mode={mode} k={g.key} label={g.label} tag={relationText(q, g)} color={partColor.outside} sub>
            <div>
              <h4 className="label mb-3 text-[10.5px] text-ink-faint">Group of outside arguments</h4>
              <p className="text-[16px] leading-snug">{g.argument}</p>
              <h4 className="label mt-6 mb-2 text-[10.5px] text-ink-faint">As the sorter summed up some of them</h4>
              {g.examples.map((x, i) => <p key={i} className="mb-1.5 text-[13.5px] text-ink-soft italic">{x}</p>)}
            </div>
            <Examples q={q} mode={mode} k={g.key} gist={mode === "defend"} all={all} />
          </Row>
        ))}
        {hidden > 0 && (
          <p className="border-b border-line py-2.5 pl-5 font-mono text-[11.5px] text-ink-faint">
            {hidden} smaller group{hidden > 1 ? "s" : ""} of outside arguments, each under 3 answers, not shown.
          </p>
        )}
        <Row q={q} mode={mode} k="unusable" label="No usable answer" color={partColor.unusable}>
          <p className="text-[16px] leading-snug">
            Answers that repeat themselves, are incoherent, refuse, restate the question, or do not address it.
          </p>
          <Examples q={q} mode={mode} k="unusable" all={all} />
        </Row>
      </div>

      <p className="mt-6 max-w-[44rem] text-[13px] leading-relaxed text-ink-soft">
        Positions are the distinct answers, each with its reason, found in writing of 1600&ndash;1950. The short names are ours; open a row for the full claim and its source.
        The pie colours give each answer&rsquo;s own verdict, read by an AI model (Claude Haiku 5.5). The rows below sort answers by the position their reason matches, so a row can hold answers with different verdicts.
      </p>
    </div>
  );
}
