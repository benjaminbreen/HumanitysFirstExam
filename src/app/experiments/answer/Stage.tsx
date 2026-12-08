"use client";

import { useEffect, useRef } from "react";
import { ModelIcon } from "@/components/ModelIcon";
import type { WhereAuthor } from "@/lib/where";

// A small physics stage. Every portrait is a heavy disc that falls under gravity and piles up on the floor.
// When an answer is placed, the visitor's own disc drops into the middle and waits while Jev reads. Then
// chosen discs lose their weight and are drawn on damped springs to fixed places around it (or to a
// height), shouldering the others aside. A disc that comes to rest sleeps and does not move again until
// something new happens or someone drags a disc.
// Position-based Verlet integration with circle–circle contacts.

export type StageBody =
  | { id: string; kind: "author"; author: WhereAuthor; note: string; quote?: string }
  | { id: string; kind: "model"; model: string; name: string; note: string };

/** "center": a fixed place in the middle cluster (`far`: on a looser outer ring, near but not with you). "float": weightless at a height (0 floor – 1 centre); `gather` draws it towards the middle. */
export type Target = { mode: "center"; delay: number; strength?: number; far?: boolean } | { mode: "float"; lift: number; delay: number; gather?: boolean };
export type Mood = "waiting" | "match" | "outside" | "soft" | "offensive" | "gibberish" | "off";
export type StageEvent = { kind: "ripple" | "recoil"; n: number } | null;

export const YOU = "you";

type Sim = {
  x: number; y: number; px: number; py: number;
  r: number; s: number;
  active: number; // time from which its target applies
  label: boolean;
  still: number; // steps spent nearly motionless
  asleep: boolean; // settled: it does not move again until woken
  hidden: boolean; // the visitor's disc, before the first answer
  grab: boolean;
  kickAt: number; kvx: number; kvy: number;
};

const STEP = 1 / 120;
const G = 3400;
const ZETA = 0.92; // springs a little under critical damping: one soft arrival, no wobble
const springDamp = (k: number) => Math.exp(-2 * ZETA * Math.sqrt(k) * STEP);
const LABEL_ROOM = 12;

/** A sentence from a model's own answers, shown in its hover card. */
export type Voice = { label: string; text: string };

export function Stage({ bodies, voices = {}, targets, height, mood, event }: {
  bodies: StageBody[]; voices?: Record<string, Voice>; targets: Record<string, Target>; height: number; mood: Mood | null; event: StageEvent;
}) {
  const box = useRef<HTMLDivElement>(null);
  const els = useRef<(HTMLDivElement | null)[]>([]);
  const sims = useRef<Sim[]>([]);
  const targetsRef = useRef(targets);
  const clock = useRef(0);
  const size = useRef({ W: 0, H: 0 });
  const drag = useRef<{ i: number; x: number; y: number; vx: number; vy: number; ox: number; oy: number } | null>(null);
  const all = [...bodies.map((b) => b.id), YOU];
  const kindOf = (i: number) => (i === bodies.length ? "you" : bodies[i].kind);
  const wake = () => sims.current.forEach((s) => { s.asleep = false; s.still = 0; });

  // New targets: note when each becomes active, so discs rise one after another. The visitor's disc
  // appears, dropping in from above, the first time it is called.
  const apply = () => {
    const T = targetsRef.current, { W } = size.current;
    sims.current.forEach((s, i) => {
      const t = T[all[i]];
      s.active = t ? clock.current + t.delay : Infinity;
      if (s.hidden && t) {
        s.hidden = false;
        s.x = s.px = W / 2; s.y = s.py = -s.r * 2;
      }
    });
    wake();
  };
  useEffect(() => {
    targetsRef.current = targets;
    apply();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targets, bodies]);

  // A ripple runs through the pile while Jev reads; a recoil throws everyone back from the visitor's disc.
  useEffect(() => {
    if (!event) return;
    const S = sims.current, { W } = size.current, you = S[S.length - 1];
    const t = clock.current;
    S.forEach((s, i) => {
      if (i === S.length - 1 || s.hidden) return;
      if (event.kind === "ripple") {
        if (targetsRef.current[all[i]]) return;
        s.kickAt = t + 0.05 + (Math.abs(s.x - W / 2) / W) * 0.7;
        s.kvx = 0; s.kvy = -(3.2 + Math.random() * 1.6);
      } else {
        const dx = s.x - you.x, d = Math.max(40, Math.abs(dx));
        s.kickAt = t + 0.02 + d / 4000;
        s.kvx = Math.sign(dx || Math.random() - 0.5) * (4 + Math.random() * 3) * Math.min(1.6, 260 / d);
        s.kvy = -(5 + Math.random() * 4);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event]);

  useEffect(() => {
    const el = box.current!;
    let W = el.clientWidth, H = el.clientHeight;
    size.current = { W, H };
    const radius = () => Math.max(15, Math.min(27, W / 36));
    const rOf = (i: number) => radius() * (kindOf(i) === "model" ? 1.12 : kindOf(i) === "you" ? 1.1 : 1);
    const setSize = () => el.style.setProperty("--d", `${2 * radius()}px`);
    setSize();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Discs arrive in a stream from above, so the pile builds up rather than appearing.
    sims.current = all.map((_, i) => {
      const r = rOf(i);
      const x = r + Math.random() * (W - 2 * r);
      const y = reduce ? H - r - Math.random() * r : -r - i * 26 - Math.random() * 30;
      return { x, y, px: x, py: y, r, s: 1, active: Infinity, label: false, still: 0, asleep: false, hidden: i === bodies.length, grab: false, kickAt: Infinity, kvx: 0, kvy: 0 };
    });

    // Targets set before the discs were built (or while they were rebuilt) still apply.
    apply();

    const ro = new ResizeObserver(() => {
      W = el.clientWidth; H = el.clientHeight;
      size.current = { W, H };
      setSize();
      sims.current.forEach((s, i) => { s.r = rOf(i); });
      wake();
    });
    ro.observe(el);

    // The middle of the cluster: halfway between the caption and the top of the resting pile, so a short
    // stage still has room. Wide stages get a wide, flat cluster; narrow ones a rounder one.
    const centreY = () => {
      const d = 2 * radius() * 1.05;
      const rows = Math.ceil(sims.current.length / Math.max(1, Math.floor(W / d)));
      return Math.max(H * 0.36, (86 + H - rows * d * 0.9) / 2 + 4);
    };
    const wide = () => W >= 640;

    const scaleFor = (i: number, mode: string | undefined) => {
      const k = kindOf(i);
      if (k === "you") return mode === "center" ? 1.5 : 1.15;
      if (mode === "far") return 1.12;
      if (mode === "center") return k === "model" ? 1.42 : 1.3;
      return mode === "float" ? 1.1 : 1;
    };

    // Fixed places in the central cluster: the visitor (or the first to arrive) in the middle, the model
    // directly below it, writers on rings around. Each disc goes to its own place, so the cluster forms
    // and then holds still.
    const slots = (input: number[]) => {
      let ids = input;
      const cx = W / 2, cy = centreY();
      const sx = wide() ? 1.45 : 1.05, sy = wide() ? 0.74 : 0.92;
      const out = new Map<number, { x: number; y: number }>();
      if (!ids.length) return out;
      const rad = (i: number) => sims.current[i].r * scaleFor(i, "center");
      const isFar = (i: number) => (targetsRef.current[all[i]] as { far?: boolean } | undefined)?.far === true;
      const far = ids.filter(isFar);
      ids = ids.filter((i) => !isFar(i));
      if (!ids.length) return out;
      out.set(ids[0], { x: cx, y: cy });
      let rest = ids.slice(1), ring = 0;
      let R = rad(ids[0]) + Math.max(...rest.map(rad), 0) + LABEL_ROOM + 10;
      while (rest.length) {
        const rr = Math.max(...rest.map(rad));
        const cap = Math.max(3, Math.floor((2 * Math.PI * R) / (2 * rr + 34)));
        const here = rest.slice(0, cap);
        const start = kindOf(here[0]) === "model" ? (wide() ? 0 : Math.PI / 2) : -Math.PI / 2 + (ring % 2 ? Math.PI / here.length : 0);
        here.forEach((id, k) => {
          const a = start + (2 * Math.PI * k) / here.length;
          out.set(id, { x: cx + Math.cos(a) * R * sx, y: cy + Math.sin(a) * R * sy });
        });
        rest = rest.slice(cap); R += 2 * rr + LABEL_ROOM + 12; ring++;
      }
      // The outer ring: a clear gap, then evenly round, starting at the top.
      if (far.length) {
        const rr = Math.max(...far.map((i) => sims.current[i].r * 1.15));
        let Rf = R + rr + 46, left = far;
        while (left.length) {
          const cap = Math.max(4, Math.floor((2 * Math.PI * Rf) / (2 * rr + 40)));
          const here = left.slice(0, cap);
          here.forEach((id, k) => {
            const a = -Math.PI / 2 + Math.PI / here.length + (2 * Math.PI * k) / here.length;
            out.set(id, { x: cx + Math.cos(a) * Rf * (sx + 0.25), y: Math.min(H - rr - LABEL_ROOM - 4, cy + Math.sin(a) * Rf * (sy - 0.06)) });
          });
          left = left.slice(cap); Rf += 2 * rr + LABEL_ROOM + 14;
        }
      }
      return out;
    };

    let raf = 0, last = performance.now(), acc = 0;
    const step = () => {
      const t = (clock.current += STEP);
      const S = sims.current, T = targetsRef.current;
      const floor = H, cx = W / 2, cy = centreY();
      const d = drag.current;
      const live = (i: number) => (t >= S[i].active ? T[all[i]] : undefined);
      const order = (i: number) => (kindOf(i) === "you" ? 0 : kindOf(i) === "model" ? 1 : 2);
      const centre = S.map((_, i) => i).filter((i) => live(i)?.mode === "center").sort((a, b) => order(a) - order(b) || S[a].active - S[b].active);
      const place = slots(centre);

      for (let i = 0; i < S.length; i++) {
        const s = S[i];
        if (s.hidden) continue;
        const tg = live(i);
        s.label = tg?.mode === "center" && kindOf(i) === "author";
        if (s.kickAt <= t) {
          s.asleep = false; s.still = 0;
          s.px = s.x - s.kvx; s.py = s.y - s.kvy;
          s.kickAt = Infinity;
        }
        const mode = tg?.mode === "center" && tg.far ? "far" : tg?.mode;
        const want = scaleFor(i, mode) + (s.grab ? 0.12 : 0);
        if (d?.i === i) {
          s.s += (want - s.s) * 0.2;
          s.px = s.x; s.py = s.y;
          s.x += (d.x - d.ox - s.x) * 0.35; s.y += (d.y - d.oy - s.y) * 0.35;
          continue;
        }
        if (s.asleep) { s.px = s.x; s.py = s.y; continue; }
        s.s += (want - s.s) * 0.09;
        let vx = s.x - s.px, vy = s.y - s.py;
        let ax = 0, ay = G, damp = 0.996;
        const p = place.get(i);
        if (tg?.mode === "center" && p) {
          const k = 30 * (tg.strength ?? 1);
          ax = k * (p.x - s.x); ay = k * (p.y - s.y);
          damp = springDamp(k);
        } else if (tg?.mode === "float") {
          const k = 24;
          ay = k * (floor - s.r - tg.lift * (floor - s.r - cy) - s.y);
          ax = tg.gather ? 5 * (cx - s.x) : 0;
          damp = springDamp(k);
        }
        vx *= damp; vy *= damp;
        const v = Math.hypot(vx, vy), vmax = 14;
        if (v > vmax) { vx *= vmax / v; vy *= vmax / v; }
        s.px = s.x; s.py = s.y;
        s.x += vx + ax * STEP * STEP;
        s.y += vy + ay * STEP * STEP;
      }

      // Contacts. A sleeping or dragged disc is immovable; discs drawn to the centre outweigh the pile.
      const mass = (i: number) => {
        if (d?.i === i || S[i].asleep) return 1e6;
        const tg = live(i);
        return tg?.mode === "center" ? 6 : tg?.mode === "float" ? 2 : 1;
      };
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < S.length; i++) {
          const a = S[i];
          if (a.hidden) continue;
          // Labelled discs keep a little room below for their name.
          const ra = a.r * a.s + (a.label ? LABEL_ROOM : 1);
          for (let j = i + 1; j < S.length; j++) {
            const b = S[j];
            if (b.hidden || (a.asleep && b.asleep)) continue;
            const rb = b.r * b.s + (b.label ? LABEL_ROOM : 1);
            let dx = b.x - a.x;
            const dy = b.y - a.y;
            const min = ra + rb;
            const dd = dx * dx + dy * dy;
            if (dd >= min * min) continue;
            // A disc balanced exactly on top of another rolls off to one side, as a real one would.
            if (Math.abs(dx) < 0.6) dx = dx >= 0 ? 0.6 : -0.6;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1, push = (min - dist) / dist;
            const ma = mass(i), mb = mass(j), wa = mb / (ma + mb), wb = ma / (ma + mb);
            a.x -= dx * push * wa; a.y -= dy * push * wa;
            b.x += dx * push * wb; b.y += dy * push * wb;
          }
        }
        for (const s of S) {
          if (s.asleep || s.hidden) continue;
          const r = s.r * s.s;
          if (s.x < r) { s.x = r; s.px = s.x + (s.x - s.px) * 0.3; }
          if (s.x > W - r) { s.x = W - r; s.px = s.x + (s.x - s.px) * 0.3; }
          if (s.y > floor - r) {
            // A heavy landing: almost no bounce, and floor friction.
            s.y = floor - r;
            s.px = s.x - (s.x - s.px) * 0.62;
            s.py = s.y + (s.y - s.py) * 0.1;
          }
        }
      }

      // A sleeping disc in the pile wakes and falls if whatever held it up has gone.
      for (let i = 0; i < S.length; i++) {
        const s = S[i];
        if (!s.asleep || s.hidden || live(i)) continue;
        const r = s.r * s.s + 1;
        if (s.y >= floor - r - 0.5) continue;
        const held = S.some((o, j) => j !== i && !o.hidden && o.y > s.y + 1 && Math.hypot(o.x - s.x, o.y - s.y) <= r + o.r * o.s + (o.label ? LABEL_ROOM : 1) + 1.5);
        if (!held) { s.asleep = false; s.still = 0; }
      }
      // Rest: a disc that has barely moved for half a second goes to sleep and stays exactly where it is.
      for (let i = 0; i < S.length; i++) {
        const s = S[i];
        if (s.asleep || s.hidden || d?.i === i) continue;
        const tg = live(i);
        const pending = (T[all[i]] && t < s.active) || s.kickAt < Infinity;
        const want = scaleFor(i, tg?.mode === "center" && tg.far ? "far" : tg?.mode);
        if (!pending && Math.hypot(s.x - s.px, s.y - s.py) < 0.06 && Math.abs(want - s.s) < 0.004) s.still++;
        else s.still = 0;
        if (s.still > 60) { s.asleep = true; s.s = want; s.px = s.x; s.py = s.y; }
      }
    };

    const frame = (now: number) => {
      acc += Math.min(0.05, (now - last) / 1000);
      last = now;
      while (acc >= STEP) { step(); acc -= STEP; }
      const S = sims.current;
      for (let i = 0; i < S.length; i++) {
        const e = els.current[i];
        if (!e) continue;
        const s = S[i];
        e.style.transform = `translate3d(${(s.x - s.r).toFixed(1)}px, ${(s.y - s.r).toFixed(1)}px, 0) scale(${s.s.toFixed(3)})`;
        e.style.zIndex = kindOf(i) === "you" ? "4" : s.grab ? "6" : s.label ? "3" : s.s > 1.02 ? "2" : "1";
        e.style.visibility = s.hidden ? "hidden" : "visible";
        e.dataset.up = s.s > 1.03 ? "1" : "";
        e.dataset.label = s.label ? "1" : "";
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bodies]);

  const point = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const release = () => {
    const d = drag.current;
    if (!d) return;
    const s = sims.current[d.i];
    // Fling: hand the pointer's last movement to the disc.
    s.px = s.x - d.vx * 0.3; s.py = s.y - d.vy * 0.3;
    s.grab = false;
    els.current[d.i]?.removeAttribute("data-grab");
    drag.current = null;
  };
  const grab = (i: number, e: React.PointerEvent) => {
    const p = point(e), s = sims.current[i];
    box.current!.setPointerCapture(e.pointerId);
    drag.current = { i, x: p.x, y: p.y, vx: 0, vy: 0, ox: p.x - s.x, oy: p.y - s.y };
    s.grab = true;
    els.current[i]?.setAttribute("data-grab", "1");
    wake();
  };
  const dim = (k: "author" | "model" | "you") => (k === "model" ? "calc(var(--d) * 1.12)" : k === "you" ? "calc(var(--d) * 1.1)" : "var(--d)");

  return (
    <div
      ref={box}
      className="stage relative touch-none overflow-hidden select-none"
      data-mood={mood ?? ""}
      style={{ height }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const p = point(e);
        d.vx = p.x - d.x; d.vy = p.y - d.y; d.x = p.x; d.y = p.y;
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div className="stage-glow pointer-events-none absolute inset-0" aria-hidden />
      {bodies.map((b, i) => (
        <div
          key={b.id}
          ref={(e) => { els.current[i] = e; }}
          className="body group absolute top-0 left-0 cursor-grab"
          style={{ width: dim(b.kind), height: dim(b.kind), transform: "translate3d(-200px,-200px,0)" }}
          onPointerDown={(e) => grab(i, e)}
        >
          <div className="disc size-full overflow-hidden rounded-full">
            {b.kind === "model" ? (
              <ModelIcon id={b.model} />
            ) : b.author.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.author.image} alt="" draggable={false} className="pointer-events-none size-full bg-surface object-cover object-top" />
            ) : (
              <span style={{ background: eraTint(b.author.born) }} className="flex size-full items-center justify-center font-serif text-[calc(var(--d)*0.38)] leading-none text-ink-soft">
                {initials(b.author.name)}
              </span>
            )}
          </div>
          {b.kind === "author" && (
            <span className="name pointer-events-none absolute top-full left-1/2 mt-[3px] -translate-x-1/2 rounded-[2px] px-1 text-[9px] leading-tight font-medium whitespace-nowrap">
              {surname(b.author.name)}
            </span>
          )}
          <span className="card pointer-events-none absolute bottom-full left-1/2 mb-2 hidden w-max max-w-[18rem] -translate-x-1/2 rounded-[3px] border border-white/10 bg-[#141414] px-2.5 py-1.5 text-left text-[12px] leading-snug text-[#cfcec8] shadow-[0_8px_30px_rgba(0,0,0,0.22)] group-hover:block">
            <span className="block font-medium text-white">{b.kind === "model" ? b.name : b.author.name}{b.kind === "author" && b.author.years ? <span className="font-normal text-[#9a9993]"> ({b.author.years})</span> : null}</span>
            {b.note && !(b.kind === "model" && voices[b.id]) && <span className="block">{b.note}</span>}
            {b.kind === "model" && voices[b.id] && (
              <>
                <span className="mt-1 block text-[#9a9993]">{voices[b.id].label}</span>
                <span className="mt-0.5 block font-serif text-[12.5px] text-[#e4e3dd]">“{voices[b.id].text}”</span>
              </>
            )}
            {b.kind === "author" && b.quote && <span className="mt-1 block font-serif text-[12.5px] text-[#e4e3dd]">“{b.quote}”</span>}
          </span>
        </div>
      ))}
      <div
        ref={(e) => { els.current[bodies.length] = e; }}
        className="body you absolute top-0 left-0 cursor-grab"
        style={{ width: dim("you"), height: dim("you"), transform: "translate3d(-200px,-200px,0)", visibility: "hidden" }}
        onPointerDown={(e) => grab(bodies.length, e)}
      >
        <span className="halo" aria-hidden />
        <div key={event?.n ?? 0} className="disc you-disc flex size-full items-center justify-center rounded-full">
          <span className="font-mono text-[calc(var(--d)*0.24)] font-semibold tracking-[0.12em]">YOU</span>
        </div>
      </div>
    </div>
  );
}

// The century of birth tints a disc with no portrait, in the author cards' era colours.
const eraTint = (born: number | null) => {
  const v = born === null ? "--ink-faint" : born < 1580 ? "--era-early" : born < 1680 ? "--era-17" : born < 1780 ? "--era-18" : born < 1880 ? "--era-19" : "--era-20";
  return `color-mix(in oklab, var(${v}) 30%, var(--surface))`;
};

const initials = (n: string) => {
  const w = n.replace(/[^\p{L}\s.-]/gu, "").split(/\s+/).filter((x) => /^\p{Lu}/u.test(x));
  return ((w[0]?.[0] ?? n[0]) + (w.length > 1 ? w.at(-1)![0] : "")).toUpperCase();
};
const surname = (n: string) => {
  const w = n.split(/\s+/);
  return w.length > 1 && !/^(of|de|von|van|du|la|le)$/i.test(w.at(-2)!) ? w.at(-1)! : n;
};
