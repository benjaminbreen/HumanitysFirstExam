"use client";

import { useState, type ReactNode } from "react";

type Tip = { k: string; w: string; a: string; kind: string; x: number; y: number };

// A floating card for the squares in PassageGrid. The text comes from each
// square's data attributes, so nothing is sent twice.
export function PassageTip({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState<Tip | null>(null);

  function move(e: React.PointerEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-kind]");
    if (!el) return setTip(null);
    const { k = "", w = "", a = "", kind = "" } = el.dataset;
    setTip({ k, w, a, kind, x: Math.min(e.clientX + 14, window.innerWidth - 316), y: e.clientY });
  }

  return (
    <div onPointerMove={move} onPointerLeave={() => setTip(null)}>
      {children}
      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 w-[300px] rounded-[3px] border border-white/10 bg-[#141414] px-3 pt-2.5 pb-3 text-[#f2f1ec] shadow-[0_8px_30px_rgba(0,0,0,0.18)]"
          style={{ left: tip.x, top: tip.y + 18 }}
        >
          <div className="num font-mono text-[11.5px] text-[#a9a9a3]">{tip.k}</div>
          <div className="mt-0.5 font-serif text-[17px] leading-snug">{tip.w}</div>
          <div className="mt-2 flex gap-2 text-[12.5px] leading-snug text-[#cfcec8]">
            <span aria-hidden className="mt-1 inline-block size-[9px] flex-none rounded-[1px]" style={{ background: `var(--grid-${tip.kind})` }} />
            {tip.a}
          </div>
        </div>
      )}
    </div>
  );
}
