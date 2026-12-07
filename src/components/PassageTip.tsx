"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

type ModelHit = { label: string; count: number; tier: string };
type Tip = {
  k: string;
  w: string;
  q: string;
  p: string;
  e: string;
  s: string;
  models: ModelHit[];
  kind: string;
  x: number;
  y: number;
};

function parseModels(raw: string): ModelHit[] {
  if (!raw) return [];
  return raw.split(",").map((part) => {
    const [label = "", c = "0", tier = "none"] = part.split(":");
    return { label, count: Number.parseInt(c, 10) || 0, tier };
  });
}

// A floating archival card for the squares in PassageGrid. The text comes from
// each square's data attributes, so nothing is sent twice.
export function PassageTip({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState<Tip | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);

  function move(e: React.PointerEvent) {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-kind]");
    if (!el) return setTip(null);
    const { k = "", w = "", q = "", p = "", e: ex = "", s = "", m = "", kind = "" } = el.dataset;
    setTip({
      k,
      w,
      q,
      p,
      e: ex,
      s,
      models: parseModels(m),
      kind,
      x: Math.min(e.clientX + 14, window.innerWidth - 346),
      y: e.clientY,
    });
  }

  useLayoutEffect(() => {
    if (!tip || !cardRef.current) return;
    const h = cardRef.current.offsetHeight;
    setTop(tip.y + 18 + h > window.innerHeight - 12 ? Math.max(12, tip.y - h - 14) : tip.y + 18);
  }, [tip]);

  return (
    <div onPointerMove={move} onPointerLeave={() => setTip(null)}>
      {children}
      {tip && (
        <div
          ref={cardRef}
          role="tooltip"
          className="pointer-events-none fixed z-50 w-[332px] rounded-[3px] border border-white/10 bg-[#141414] px-3.5 pt-2.5 pb-3 text-[#f2f1ec] shadow-[0_8px_30px_rgba(0,0,0,0.28)]"
          style={{ left: tip.x, top: top || tip.y + 18 }}
        >
          <div className="num font-mono text-[11px] text-[#9b9b95]">{tip.k}</div>
          <div className="mt-0.5 font-serif text-[17px] leading-snug">{tip.w}</div>
          {tip.q && <div className="mt-1 text-[12px] leading-snug text-[#a9a9a3]">{tip.q}</div>}
          {tip.e && (
            <div className="mt-1.5 font-serif text-[13px] leading-snug text-[#9b9b95] italic">
              “{tip.e}”
            </div>
          )}

          <div className="mt-2.5 border-t border-white/10 pt-2">
            {tip.p ? (
              <div className="flex items-start gap-2 text-[13px] leading-snug text-[#f2f1ec]">
                <span
                  aria-hidden
                  className="mt-[4px] inline-block size-[9px] flex-none rounded-[1px]"
                  style={{ background: `var(--grid-${tip.kind})` }}
                />
                <span>“{tip.p}”</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[12.5px] text-[#a9a9a3]">
                <span
                  aria-hidden
                  className="inline-block size-[9px] flex-none rounded-[1px]"
                  style={{ background: `var(--grid-${tip.kind})` }}
                />
                <span>{tip.s}</span>
              </div>
            )}

            {tip.models.length > 0 && (
              <>
                <div className="num mt-2 font-mono text-[11px] text-[#9b9b95]">{tip.s}</div>
                <div className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 font-mono text-[10.5px]">
                  {tip.models.map((m) => (
                    <span
                      key={m.label}
                      className={m.count > 0 ? "inline-flex items-center gap-1 text-[#f2f1ec]" : "text-white/25"}
                    >
                      {m.count > 0 && (
                        <span
                          aria-hidden
                          className="inline-block size-[6px] rounded-[1px]"
                          style={{ background: `var(--grid-${m.tier})` }}
                        />
                      )}
                      {m.label}
                      {m.count > 0 && <span className="num text-[#a9a9a3]">{m.count}</span>}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
