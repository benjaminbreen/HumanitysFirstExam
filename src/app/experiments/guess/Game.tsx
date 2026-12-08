"use client";

import Link from "next/link";
import { useState } from "react";
import type { GuessItem, GuessKind } from "@/lib/play";

const KINDS: { id: GuessKind; label: string; short: string }[] = [
  { id: "period", label: "A person, 1600–1950", short: "Person" },
  { id: "talkie", label: "Talkie 1930", short: "Talkie 1930" },
  { id: "modern", label: "A present-day model", short: "Present-day model" },
];
const PER_KIND = 4;
const name = (k: GuessKind) => KINDS.find((x) => x.id === k)!.short;

function shuffle<T>(xs: T[]) {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function Game({ items }: { items: GuessItem[] }) {
  const [round, setRound] = useState<GuessItem[] | null>(null);
  const [picks, setPicks] = useState<GuessKind[]>([]);
  const [at, setAt] = useState(0);

  const start = () => {
    setRound(shuffle(KINDS.flatMap((k) => shuffle(items.filter((i) => i.kind === k.id)).slice(0, PER_KIND))));
    setPicks([]);
    setAt(0);
  };

  if (!round)
    return (
      <button type="button" onClick={start} className="rounded-[3px] border border-ink bg-ink px-5 py-2.5 font-medium text-bg hover:opacity-85">
        Start: {PER_KIND * KINDS.length} excerpts
      </button>
    );

  const right = picks.filter((p, i) => p === round[i].kind).length;

  if (at >= round.length)
    return (
      <div className="max-w-3xl">
        <p className="font-pixel text-[32px] leading-none">{right} / {round.length}</p>
        <p className="mt-3 text-[15px] text-ink-soft">Guessing at random gets 4 right on average.</p>
        <table className="mt-6 text-[14px]">
          <thead>
            <tr className="label text-left">
              <th className="pr-6 pb-2 font-normal">It was</th>
              {KINDS.map((k) => <th key={k.id} className="pr-6 pb-2 font-normal">You said {k.id === "period" ? "person" : k.short}</th>)}
            </tr>
          </thead>
          <tbody>
            {KINDS.map((t) => (
              <tr key={t.id} className="border-t border-line">
                <td className="py-1.5 pr-6">{t.short}</td>
                {KINDS.map((g) => {
                  const n = round.filter((r, i) => r.kind === t.id && picks[i] === g.id).length;
                  return <td key={g.id} className={`num py-1.5 pr-6 font-mono ${t.id === g.id ? "text-ink" : n ? "text-ink-soft" : "text-ink-faint"}`}>{n}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <ol className="mt-8 space-y-4">
          {round.map((r, i) => (
            <li key={r.id} className="border-t border-line pt-3">
              <p className="font-serif text-[1.02rem] leading-[1.55]">{r.text}</p>
              <p className="mt-1.5 text-[13px] text-ink-soft">
                <span className={picks[i] === r.kind ? "text-verified" : "text-[var(--weakens)]"}>{picks[i] === r.kind ? "Right" : `You said ${name(picks[i]).toLowerCase()}`}</span>
                {" · "}
                <Link href={r.href} className="hover:text-ink hover:underline">{r.who}, {r.detail}</Link>
              </p>
            </li>
          ))}
        </ol>
        <button type="button" onClick={start} className="mt-8 rounded-[3px] border border-ink px-4 py-2 text-[15px] font-medium hover:bg-surface">
          Play again
        </button>
      </div>
    );

  const item = round[at];
  const picked = picks[at];

  return (
    <div className="max-w-3xl">
      <div className="label flex items-baseline justify-between">
        <span>{at + 1} of {round.length}</span>
        <span>{right} right</span>
      </div>
      <p className="mt-4 text-[14px] text-ink-soft">Written in answer to: {item.question}</p>
      <blockquote className="mt-3 min-h-[9.5rem] border-l-2 border-rule pl-4 font-serif text-[1.3rem] leading-[1.5] sm:text-[1.45rem]">{item.text}</blockquote>

      {!picked ? (
        <div className="mt-6 flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k.id} type="button" onClick={() => setPicks([...picks, k.id])} className="rounded-[3px] border border-ink-faint px-4 py-2 text-[15px] font-medium hover:border-ink hover:bg-surface">
              {k.label}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <p className="text-[1.05rem]">
            <span className={`font-semibold ${picked === item.kind ? "text-verified" : "text-[var(--weakens)]"}`}>{picked === item.kind ? "Right." : "No."}</span>{" "}
            {item.kind === "period" ? (
              <>A person wrote it: {item.who}, <em>{item.detail.replace(/, (\d{4})$/, "")}</em>, {item.detail.match(/\d{4}$/)?.[0]}.</>
            ) : (
              <>{item.who} wrote it ({item.detail} to this question).</>
            )}{" "}
            <Link href={item.href} className="text-modern hover:underline">{item.kind === "period" ? "See the question" : "See its answers"}</Link>
          </p>
          <button type="button" onClick={() => setAt(at + 1)} autoFocus className="mt-4 rounded-[3px] border border-ink bg-ink px-4 py-2 text-[15px] font-medium text-bg hover:opacity-85">
            {at + 1 === round.length ? "See the score" : "Next"}
          </button>
        </div>
      )}
    </div>
  );
}
