"use client";

import { useEffect, useState } from "react";

// Hover cards for any element with a data-tip attribute (and an optional data-tip-title).
// Mounted once in the root layout. The card is fixed to the viewport, so it is not cut off
// inside a scrolling table. It opens on hover, on keyboard focus and on a tap.
type Tip = { title: string; text: string; x: number; y: number; below: boolean };

const WIDTH = 300;

function place(el: HTMLElement): Tip {
  const r = el.getBoundingClientRect();
  const x = Math.max(8, Math.min(r.left + r.width / 2 - WIDTH / 2, window.innerWidth - WIDTH - 8));
  const below = r.top < 180;
  return { title: el.dataset.tipTitle ?? "", text: el.dataset.tip ?? "", x, y: below ? r.bottom + 8 : r.top - 8, below };
}

export function Tips() {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    let current: HTMLElement | null = null;
    const target = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>("[data-tip]") : null);
    const show = (el: HTMLElement | null) => {
      current = el;
      setTip(el ? place(el) : null);
    };
    const over = (e: Event) => {
      const el = target(e);
      if (el !== current) show(el);
    };
    const tap = (e: Event) => {
      const el = target(e);
      show(el && el === current && e.type === "click" && (e as PointerEvent).pointerType !== "mouse" ? null : el);
    };
    const hide = () => show(null);
    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("focusout", hide);
    document.addEventListener("click", tap);
    window.addEventListener("scroll", hide, { passive: true });
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("click", tap);
      window.removeEventListener("scroll", hide);
    };
  }, []);

  if (!tip) return null;
  return (
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 rounded-[3px] border border-white/10 bg-[#141414] px-3.5 pt-2.5 pb-3 text-left text-[#f2f1ec] shadow-[0_8px_30px_rgba(0,0,0,0.22)]"
      style={{ left: tip.x, width: WIDTH, ...(tip.below ? { top: tip.y } : { bottom: window.innerHeight - tip.y }) }}
    >
      {tip.title && <div className="mb-1 text-[14px] font-medium">{tip.title}</div>}
      <div className="text-[13px] leading-snug font-normal tracking-normal normal-case text-[#cfcec8]">{tip.text}</div>
    </div>
  );
}
