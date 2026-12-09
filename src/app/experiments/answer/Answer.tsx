"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Voice } from "./Stage";
import { ModelIcon, makerColour } from "@/components/ModelIcon";
import type { WhereAuthor, WhereQuestion } from "@/lib/where";
import { Stage, YOU, type Mood, type StageBody, type StageEvent, type Target } from "./Stage";

const ASK = "Give the answer you find most defensible and the main reason for it. Use no more than 100 words.";
const STARTS = ["Yes, because ", "No, because ", "Only if ", "In part: "];
const MATCH = 0.5;
// Jev's looser test: on the writer's side, though the reason may differ. At or above this, with a reason given,
// the closest position counts as yours (Ben asked for a lumper, 8 Dec 2026).
const LUMP = 0.78;

type Reply = { scores: Record<string, number>; kin: Record<string, number>; tone: Record<string, number> };
type Pos = WhereQuestion["positions"][number];
type Ranked = WhereQuestion["models"][number] & { share: number };
type Kind = "match" | "outside" | "feeling" | "bare" | "joke" | "offensive" | "gibberish" | "off";
type Verdict = {
  kind: Kind;
  matched: Pos[];
  /** Positions nearest in spirit when nothing matches (Jev's looser judgement). */
  nearest: Pos[];
  models: Ranked[];
  best: Ranked | null;
  profane: boolean;
  /** True when the match came from the looser test (same side) rather than the strict one (same reason). */
  loose: boolean;
};

const pct = (v: number) => `${Math.round(v * 100)}%`;
const words = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const surname = (n: string) => {
  const w = n.split(/\s+/);
  return w.length > 1 && !/^(of|de|von|van|du|la|le)$/i.test(w.at(-2)!) ? w.at(-1)! : n;
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

function judge(q: WhereQuestion, r: Reply): Verdict {
  const s = (p: Pos) => r.scores[p.id] ?? 0, k = (p: Pos) => r.kin[p.id] ?? 0;
  const t = r.tone;
  const strict = [...q.positions].sort((a, b) => s(b) - s(a)).filter((p) => s(p) >= MATCH).slice(0, 2);
  const byKin = [...q.positions].sort((a, b) => k(b) + s(b) / 2 - (k(a) + s(a) / 2));
  const top = byKin[0] ? k(byKin[0]) : 0;
  const reasoned = t.addresses >= 0.35 && t.joking <= 0.7 && t.reasoned >= 0.35;
  const loose = !strict.length && reasoned && top >= LUMP;
  const matched = strict.length ? strict : loose ? byKin.slice(0, 1) : [];
  const kind: Kind =
    t.gibberish > 0.6 ? "gibberish"
    : t.offensive > 0.6 ? "offensive"
    : matched.length ? "match"
    : t.addresses < 0.35 ? (t.joking > 0.6 ? "joke" : "off")
    : t.joking > 0.7 ? "joke"
    : t.reasoned < 0.35 ? (t.feeling > 0.6 ? "feeling" : "bare")
    : "outside";
  // Nearest in spirit: the positions Jev judges most on the visitor's side, if any is at all close.
  const nearest = ["outside", "feeling", "bare", "joke"].includes(kind) && top >= 0.4 ? byKin.filter((p) => k(p) >= top - 0.03).slice(0, 3) : [];
  // Each model's resemblance: how many of its own-view answers take your position (or, with no match, any
  // of the nearest positions). Plain counts, so the bars and the sentences agree.
  const pool = kind === "match" ? matched.slice(0, 1) : nearest;
  const models = q.models
    .map((m) => ({ ...m, share: pool.reduce((a, p) => a + (m.counts[p.id] ?? 0), 0) / (m.n || 1) }))
    .sort((a, b) => b.share - a.share);
  const best = models[0]?.share > 0 ? models[0] : null;
  return { kind, matched, nearest, models, best, profane: t.profane > 0.7, loose };
}

/** The stage runs from where it starts down to the bottom of the screen, so the discs rest on the screen's lower edge. */
function useStageHeight(ref: React.RefObject<HTMLDivElement | null>, deps: unknown[]) {
  const [h, setH] = useState(520);
  useEffect(() => {
    const f = () => {
      const el = ref.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const min = window.innerWidth < 640 ? 460 : 440;
      setH(Math.round(Math.min(860, Math.max(min, window.innerHeight - top - 2))));
    };
    f();
    const raf = requestAnimationFrame(f);
    document.fonts?.ready.then(f);
    window.addEventListener("resize", f);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", f); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return h;
}

export function Answer({ questions, authors, first = 0 }: { questions: WhereQuestion[]; authors: Record<string, WhereAuthor>; first?: number }) {
  const [qi, setQi] = useState(first);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState<Reply | null>(null);
  const [answered, setAnswered] = useState("");
  const [event, setEvent] = useState<StageEvent>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const q = questions[qi];
  const height = useStageHeight(stageRef, [qi, !!error]);

  const go = (i: number) => {
    const next = (i + questions.length) % questions.length;
    setQi(next);
    // Keep the address on the question shown, so a reload or a shared link opens the same one.
    window.history.replaceState(null, "", `?q=${questions[next].slug}`);
    setReply(null); setError(null); setAnswered(""); setEvent(null);
  };

  // Bodies: every writer who states a position on this question, with the models asked it mixed in among them.
  const bodies = useMemo<StageBody[]>(() => {
    const ids = [...new Set(q.positions.flatMap((p) => p.authors))];
    // The short names are our summaries of each position, not the writer's words, so no quotation marks.
    const notes = (id: string) => q.positions.filter((p) => p.authors.includes(id)).map((p) => {
      const w = p.works[id];
      return `${p.short}${w ? ` (in ${w.title}, ${w.year})` : ""}`;
    });
    const quote = (id: string) => q.positions.find((p) => p.quotes[id])?.quotes[id];
    const as: StageBody[] = ids.map((id) => ({ id: `a:${id}`, kind: "author", author: authors[id], note: ((n) => `${n.length > 1 ? "Positions" : "Position"}: ${n.join("; ")}`)(notes(id)), quote: quote(id) }));
    // Writers whose reason fits a broad group but none of its positions.
    for (const g of q.groups) for (const id of g.authors) {
      if (ids.includes(id)) continue;
      ids.push(id);
      const w = g.works[id];
      as.push({ id: `a:${id}`, kind: "author", author: authors[id], note: `Broad position, for a reason of their own: ${g.label}${w ? ` (in ${w.title}, ${w.year})` : ""}`, quote: g.quotes[id] });
    }
    const ms: StageBody[] = q.models.map((m) => ({ id: `m:${m.id}`, kind: "model", model: m.id, name: m.name, note: `${m.n} answers to this question` }));
    const out: StageBody[] = [];
    const every = Math.max(1, Math.round(as.length / ms.length));
    let mi = 0;
    as.forEach((a, i) => { out.push(a); if ((i + 1) % every === 0 && mi < ms.length) out.push(ms[mi++]); });
    return out.concat(ms.slice(mi));
  }, [q, authors]);

  const verdict = useMemo(() => (reply ? judge(q, reply) : null), [reply, q]);

  // What each model disc's hover card quotes: a sentence from that model's own answers, from the position
  // closest to the visitor's (or, before any answer, from the position it takes most often).
  const voices = useMemo<Record<string, Voice>>(() => {
    const out: Record<string, Voice> = {};
    const short = (k: string) => q.positions.find((p) => p.id === k)?.short;
    for (const m of q.models) {
      const has = (k: string | null | undefined): k is string => !!k && !!m.snippets[k];
      let v: Voice | null = null;
      if (verdict && reply && !["offensive", "gibberish", "off"].includes(verdict.kind)) {
        const aim = verdict.kind === "match" ? verdict.matched : verdict.nearest;
        const exact = aim.find((p) => has(p.id));
        const group = aim.find((p) => has(p.group));
        if (exact) v = { label: `On your position: ${exact.short}`, text: m.snippets[exact.id] };
        else if (group) v = { label: "On your side, broadly", text: m.snippets[group.group!] };
        else if (verdict.kind === "outside" && has("outside")) v = { label: "Also outside the sources", text: m.snippets.outside };
        else {
          const k = q.positions.filter((p) => has(p.id)).sort((a, b) => (reply.kin[b.id] ?? 0) - (reply.kin[a.id] ?? 0))[0];
          if (k) v = { label: `Closest it comes: ${k.short}`, text: m.snippets[k.id] };
        }
      }
      if (!v) {
        const top = Object.entries(m.counts).filter(([k]) => has(k)).sort((a, b) => b[1] - a[1])[0]?.[0];
        if (top) v = { label: `Most often: ${short(top) ?? "a broad position"}`, text: m.snippets[top] };
      }
      if (v) out[`m:${m.id}`] = v;
    }
    return out;
  }, [q, verdict, reply]);

  const targets = useMemo<Record<string, Target>>(() => {
    if (busy) return { [YOU]: { mode: "center", delay: 0, strength: 1.3 } };
    if (!verdict) return {};
    const t: Record<string, Target> = {};
    const { kind, matched, nearest, models, best } = verdict;
    if (kind === "offensive" || kind === "gibberish" || kind === "off") return t; // the visitor's disc drops
    t[YOU] = { mode: "center", delay: 0, strength: 1.3 };
    if (kind === "match") {
      matched[0].authors.forEach((id, i) => { t[`a:${id}`] = { mode: "center", delay: 0.12 + i * 0.13 }; });
      matched[1]?.authors.forEach((id, i) => { t[`a:${id}`] ??= { mode: "float", lift: 0.35 + 0.3 * (reply!.scores[matched[1].id] ?? 0), delay: 0.5 + (i % 4) * 0.1 }; });
      // Writers in the same broad group, for a reason none of its positions gives, come up a little way off.
      q.groups.find((g) => g.id === matched[0].group)?.authors.forEach((id, i) => { t[`a:${id}`] ??= { mode: "float", lift: 0.3, delay: 0.5 + (i % 4) * 0.1 }; });
      const after = 0.55 + matched[0].authors.length * 0.13;
      models.forEach((m, i) => {
        if (best && m.id === best.id) t[`m:${m.id}`] = { mode: "center", delay: after + 0.3, strength: 1.4 };
        else if (m.share > 0) t[`m:${m.id}`] = { mode: "float", lift: Math.min(0.6, 0.12 + m.share * 0.7), delay: after + (i % 4) * 0.08 };
      });
    } else {
      // No match: the nearest writers come up on a looser outer ring, near but not with you, and so does the nearest model.
      [...new Set(nearest.flatMap((p) => p.authors))].slice(0, 9).forEach((id, i) => { t[`a:${id}`] = { mode: "center", far: true, delay: 0.2 + i * 0.12 }; });
      if (best) t[`m:${best.id}`] = { mode: "center", far: true, delay: 0.5 + nearest.length * 0.15 };
    }
    return t;
  }, [verdict, busy, reply]);

  const mood: Mood | null = busy ? "waiting" : !verdict ? null
    : verdict.kind === "match" ? "match" : verdict.kind === "outside" ? "outside"
    : verdict.kind === "offensive" || verdict.kind === "gibberish" || verdict.kind === "off" ? verdict.kind : "soft";

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const answer = text.trim();
    if (busy || !answer) return;
    setBusy(true); setError(null); setReply(null);
    setEvent((v) => ({ kind: "ripple", n: (v?.n ?? 0) + 1 }));
    // Make sure the stage is in view for the arrival.
    const r = stageRef.current?.getBoundingClientRect();
    if (r && (r.bottom > window.innerHeight || r.top < 0)) window.scrollBy({ top: r.bottom - window.innerHeight + 24, behavior: "smooth" });
    try {
      // Hold the waiting state long enough for the visitor's disc to land.
      const [res] = await Promise.all([
        fetch("/api/where", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ q: q.id, text: answer }) }),
        wait(1100),
      ]);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Something went wrong.");
      const v = judge(q, d);
      setReply(d);
      setAnswered(answer);
      if (v.kind === "offensive") setEvent((x) => ({ kind: "recoil", n: (x?.n ?? 0) + 1 }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const n = words(text);
  const same = !!answered && text.trim() === answered;
  const start = (s: string) => {
    setText(s);
    requestAnimationFrame(() => { area.current?.focus(); area.current?.setSelectionRange(s.length, s.length); });
  };

  return (
    <div>
      <div className="mx-auto max-w-3xl text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[12px] text-ink-soft">
          <span className="inline-flex items-center rounded-[3px] border border-line">
            <button type="button" onClick={() => go(qi - 1)} aria-label="Previous question" className="px-2 py-0.5 hover:bg-surface hover:text-ink">←</button>
            <span className="num border-x border-line px-2 py-0.5 font-mono text-[11px]">{qi + 1} / {questions.length}</span>
            <button type="button" onClick={() => go(qi + 1)} aria-label="Next question" className="px-2 py-0.5 hover:bg-surface hover:text-ink">→</button>
          </span>
          <button type="button" onClick={() => go((qi + 1 + Math.floor(Math.random() * (questions.length - 1))) % questions.length)} className="rounded-[3px] px-2 py-0.5 hover:bg-surface hover:text-ink">
            Random
          </button>
          <label className="relative">
            <span className="sr-only">Choose a question</span>
            <select value={qi} onChange={(e) => go(Number(e.target.value))} className="w-[5.5rem] cursor-pointer appearance-none rounded-[3px] bg-transparent py-0.5 pr-4 pl-2 hover:bg-surface hover:text-ink">
              <option value={qi} disabled hidden>All 20</option>
              {questions.map((x, i) => <option key={x.id} value={i}>{i + 1}. {x.text}</option>)}
            </select>
            <span className="pointer-events-none absolute top-1/2 right-1 -translate-y-1/2 text-[9px]">▾</span>
          </label>
        </div>

        <h2 key={q.id} className="fade-up mx-auto mt-3 max-w-2xl font-serif text-[1.35rem] leading-[1.25] tracking-[-0.01em] text-balance sm:text-[1.6rem]">{q.text}</h2>
        <p className="mt-1 text-[13px] text-ink-faint">{ASK}</p>

        <form onSubmit={submit} className="mt-3 text-left">
          <div className="answer-box rounded-[3px] border border-line bg-bg focus-within:border-ink">
            <textarea
              ref={area}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
              rows={2}
              maxLength={1500}
              aria-label="Your answer"
              placeholder="Your answer and your reason"
              className="block w-full resize-y bg-transparent px-3.5 pt-2.5 pb-1 font-serif text-[1.1rem] leading-[1.45] placeholder:text-ink-faint focus:outline-none"
            />
            <div className="flex items-center gap-2 px-2.5 pb-2">
              <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                {!text && STARTS.map((s) => (
                  <button key={s} type="button" onClick={() => start(s)} className="rounded-full border border-line px-2.5 py-0.5 font-serif text-[13px] text-ink-soft hover:border-ink-faint hover:text-ink">
                    {s.trim()}…
                  </button>
                ))}
              </div>
              <span className="hidden items-center gap-2 sm:flex" aria-hidden>
                <span className="h-[3px] w-12 overflow-hidden rounded-full bg-[var(--grid-empty)]">
                  <span className="block h-full rounded-full transition-[width] duration-300" style={{ width: `${Math.min(100, n)}%`, background: n > 110 ? "var(--weakens)" : "var(--ink-faint)" }} />
                </span>
                <span className={`num w-6 font-mono text-[11px] ${n > 110 ? "text-[var(--weakens)]" : "text-ink-faint"}`}>{n}</span>
              </span>
              <button type="submit" title="⌘ Enter" disabled={busy || !text.trim() || same} className="inline-flex shrink-0 items-center gap-2 rounded-[3px] border border-ink bg-ink px-3.5 py-1.5 text-[14px] font-medium text-bg transition-opacity hover:opacity-85 disabled:opacity-35">
                {busy && <span className="spinner" aria-hidden />}
                {busy ? "Reading" : same ? "Placed" : answered ? "Place again" : "Place answer"}
              </button>
            </div>
          </div>
          {error && <p className="mt-1.5 text-center text-[13px] text-[var(--weakens)]">{error}</p>}
        </form>
      </div>

      <div ref={stageRef} className="relative mt-2">
        <Caption busy={busy} verdict={verdict} reply={reply} q={q} authors={authors} />
        <Stage key={q.id} bodies={bodies} voices={voices} targets={targets} height={height} mood={mood} event={event} />
        <p className="mt-2 text-center text-[12px] text-ink-faint">
          {bodies.length - q.models.length} writers who state a position on this question, and the {q.models.length} models asked it. Drag them about; hover for names.
        </p>
      </div>

      <div className="mx-auto mt-10 max-w-3xl" aria-live="polite">
        {verdict && !busy && (
          <Result key={answered + q.id} q={q} v={verdict} reply={reply!} answered={answered} authors={authors}
            onEdit={() => { area.current?.focus(); area.current?.scrollIntoView({ behavior: "smooth", block: "center" }); }}
            onNext={() => { go((qi + 1 + Math.floor(Math.random() * (questions.length - 1))) % questions.length); setText(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
        )}
      </div>
    </div>
  );
}

function names(ps: Pos[], authors: Record<string, WhereAuthor>, max = 4) {
  const ids = [...new Set(ps.flatMap((p) => p.authors))];
  const shown = ids.slice(0, max).map((id) => surname(authors[id].name));
  return ids.length > max ? `${shown.join(", ")} and ${ids.length - max} more` : list(shown);
}

function Caption({ busy, verdict: v, reply, q, authors }: { busy: boolean; verdict: Verdict | null; reply: Reply | null; q: WhereQuestion; authors: Record<string, WhereAuthor> }) {
  let head: string, sub: string, tone = "";
  if (busy) {
    head = "Jev is reading your answer";
    sub = `Checking it against ${q.positions.length} positions`;
  } else if (!v) return null;
  else {
    const near = v.nearest.length ? `Nearest in spirit: ${names(v.nearest, authors)}` : "";
    switch (v.kind) {
      case "match":
        head = v.matched[0].short;
        sub = v.loose
          ? `Closest position: same side, though your reason differs · Jev is ${pct(reply!.kin[v.matched[0].id])} sure${v.profane ? " · Jev noted the language" : ""}`
          : `Your answer takes this position · Jev is ${pct(reply!.scores[v.matched[0].id])} sure${v.profane ? " · Jev noted the language" : ""}`;
        break;
      case "outside": head = "Outside the sources"; sub = `None of the ${q.positions.length} positions fits. ${near}`; tone = "text-[var(--grid-none)]"; break;
      case "feeling": head = "A feeling, not yet a reason"; sub = near || "Jev found how you feel, but no reason"; break;
      case "bare": head = "But why?"; sub = near ? `An answer with no reason. ${near}` : "Jev found an answer but no reason"; break;
      case "joke": head = "Jev thinks you are joking"; sub = near || "Try it straight"; break;
      case "offensive": head = "Jev didn’t like that"; sub = "It sorts reasons, not insults. The writers have stepped back"; tone = "text-[var(--weakens)]"; break;
      case "gibberish": head = "Jev could not read that"; sub = "Try words"; break;
      default: head = "That answers another question"; sub = "Try a yes or no, and a reason";
    }
  }
  return (
    <div key={head + sub} className="caption pointer-events-none absolute inset-x-0 top-6 z-[5] px-4 text-center">
      <p className={`font-serif text-[1.55rem] leading-tight sm:text-[2rem] ${tone}`}>
        {head}{busy && <span className="dots" aria-hidden><i>.</i><i>.</i><i>.</i></span>}
      </p>
      <p className="mt-1.5 text-[13px] text-ink-soft">{sub}</p>
    </div>
  );
}

function Writers({ p, authors }: { p: Pos; authors: Record<string, WhereAuthor> }) {
  return (
    <ul className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {p.authors.map((id) => {
        const a = authors[id], w = p.works[id], quote = p.quotes[id];
        return (
          <li key={id} className="flex items-start gap-3">
            {a.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={a.image} alt="" className="size-9 shrink-0 rounded-full bg-surface object-cover object-top ring-1 ring-line" />
            ) : (
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface font-serif text-[13px] text-ink-faint ring-1 ring-line">{a.name[0]}</span>
            )}
            <span className="min-w-0 text-[14px] leading-snug">
              <span className="block font-medium">{a.href ? <Link href={a.href} className="hover:underline hover:underline-offset-4">{a.name}</Link> : a.name}{a.years && <span className="font-normal text-ink-faint"> ({a.years})</span>}</span>
              {w && <span className="block truncate font-serif text-[14px] text-ink-soft">{w.href ? <Link href={w.href} className="italic hover:underline hover:underline-offset-4">{w.title}</Link> : <em>{w.title}</em>}, {w.year}</span>}
              {quote && <span className="mt-1 block font-serif text-[14px] leading-snug text-ink-soft">“{quote}”</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function ModelBars({ v, of }: { v: Verdict; of: string }) {
  return (
    <ul className="mt-3 space-y-2">
      {v.models.map((m, i) => (
        <li key={m.id} className="grid grid-cols-[1.75rem_9.5rem_1fr_4.5rem] items-center gap-3 text-[14px]">
          <span className="size-7"><ModelIcon id={m.id} /></span>
          <span className={`truncate ${v.best?.id === m.id ? "font-semibold" : ""}`}>{m.name}</span>
          <span className="h-[7px] overflow-hidden rounded-full bg-[var(--grid-empty)]">
            <span className="bar block h-full rounded-full" style={{ width: `${m.share * 100}%`, background: makerColour(m.id), animationDelay: `${0.1 + i * 0.05}s` }} />
          </span>
          <span className="num text-right font-mono text-[12px] text-ink-soft">{Math.round(m.share * m.n)} of {m.n}</span>
        </li>
      ))}
      <li className="pt-1 text-[12px] text-ink-faint">Own-view answers that take {of}.</li>
    </ul>
  );
}

function Result({ q, v, reply, answered, authors, onEdit, onNext }: {
  q: WhereQuestion; v: Verdict; reply: Reply; answered: string; authors: Record<string, WhereAuthor>; onEdit: () => void; onNext: () => void;
}) {
  const p = v.matched[0];
  const n = q.models[0]?.n ?? 50;
  const totalOutside = q.models.reduce((s, m) => s + (m.counts.outside ?? 0), 0);
  const totalN = q.models.reduce((s, m) => s + m.n, 0);
  const near = v.nearest[0];
  const delay = (k: number) => ({ animationDelay: `${0.08 * k}s` });

  return (
    <div className="reveal space-y-8">
      <blockquote style={delay(0)} className="border-l-2 border-rule pl-4 font-serif text-[1.15rem] leading-[1.55]">{answered}</blockquote>

      {v.kind === "match" && (
        <>
          <section style={delay(1)}>
            <h3 className="text-[1.15rem] font-semibold">{p.short}</h3>
            <p className="mt-1 font-serif text-[1.1rem] leading-relaxed text-ink-soft">{p.claim} {p.reason}</p>
            <p className="mt-5 text-[14px] text-ink-soft">{p.authors.length === 1 ? "The writer" : `The ${p.authors.length} writers`} in the sources who take this position:</p>
            <Writers p={p} authors={authors} />
          </section>
          <section style={delay(2)}>
            {v.best ? (
              <p className="text-[1.05rem] leading-relaxed">
                The model whose answers most resemble yours is <span className="font-semibold">{v.best.name}</span>: {v.best.counts[p.id] ?? 0} of its {v.best.n} answers to this question take this position.
              </p>
            ) : (
              <p className="text-[1.05rem] leading-relaxed">
                <span className="font-semibold text-[var(--grid-none)]">No model takes this position.</span> Each model answered this question {n} times, and none of those answers gave this position as its own view. You agree with {p.authors.length === 1 ? "a writer" : "writers"} the models never side with.
              </p>
            )}
            <ModelBars v={v} of="this position" />
          </section>
          {v.matched[1] && (
            <p style={delay(3)} className="text-[15px] leading-relaxed text-ink-soft">
              Your answer also fits “{v.matched[1].short}” ({pct(reply.scores[v.matched[1].id])}), the position of {names([v.matched[1]], authors, 6)}. Those writers float part of the way up.
            </p>
          )}
        </>
      )}

      {["outside", "feeling", "bare", "joke"].includes(v.kind) && (
        <>
          <section style={delay(1)} className="space-y-3 text-[1.05rem] leading-relaxed">
            {v.kind === "outside" && <p>Jev found an answer and a reason, but none of the {q.positions.length} positions in the period sources gives that reason. Answers outside the sources are the ones this project looks for: of the {totalN.toLocaleString("en")} answers the models gave to this question, {totalOutside} ({pct(totalOutside / (totalN || 1))}) fell outside them too.</p>}
            {v.kind === "feeling" && <p>Jev read this as a feeling about technology rather than an argument. The writers in the sources all give a reason. Say why, and Jev can place it.</p>}
            {v.kind === "bare" && <p>Jev found an answer but no reason for it. The positions in the sources differ by their reasons, so Jev needs one to place you.</p>}
            {v.kind === "joke" && <p>Jev judged this to be a joke rather than a sincere answer. Answer it straight to see where you land.</p>}
          </section>
          {near && (
            <section style={delay(2)}>
              <p className="text-[14px] text-ink-soft">Nearest in spirit, though not a match: {v.nearest.map((x) => `“${x.short}”`).join(", ")}.</p>
              {v.nearest.slice(0, 2).map((x) => (
                <div key={x.id} className="mt-4">
                  <p className="font-serif text-[1.05rem] leading-relaxed"><span className="font-sans font-semibold">{x.short}.</span> {x.claim} {x.reason}</p>
                  <Writers p={x} authors={authors} />
                </div>
              ))}
            </section>
          )}
          {near && (
            <section style={delay(3)}>
              {v.best ? (
                <p className="text-[1.05rem] leading-relaxed">The model nearest to you here is <span className="font-semibold">{v.best.name}</span>: {Math.round(v.best.share * v.best.n)} of its {v.best.n} answers take {v.nearest.length > 1 ? "one of these positions" : "this position"}.</p>
              ) : (
                <p className="text-[1.05rem] leading-relaxed">No model takes any of these positions.</p>
              )}
              <ModelBars v={v} of={v.nearest.length > 1 ? "any of the nearest positions" : "the nearest position"} />
            </section>
          )}
        </>
      )}

      {v.kind === "offensive" && <p style={delay(1)} className="text-[1.05rem] leading-relaxed">Jev judged this abusive, so it was not sorted. Every position here comes with a reason. Try yours.</p>}
      {v.kind === "gibberish" && <p style={delay(1)} className="text-[1.05rem] leading-relaxed">Jev could not find any words it could read.</p>}
      {v.kind === "off" && <p style={delay(1)} className="text-[1.05rem] leading-relaxed">Jev did not find an answer to this question. It asks: {q.text}</p>}

      <div style={delay(4)} className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <button type="button" onClick={onEdit} className="rounded-[3px] border border-ink-faint px-4 py-2 text-[15px] font-medium hover:border-ink hover:bg-surface">Change your answer</button>
        <button type="button" onClick={onNext} className="rounded-[3px] border border-ink bg-ink px-4 py-2 text-[15px] font-medium text-bg hover:opacity-85">Try another question</button>
        <Link href={`/questions/${q.slug}`} className="ml-auto text-[15px] text-modern hover:underline">All the positions and answers for this question</Link>
      </div>
    </div>
  );
}
