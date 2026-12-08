"use client";

import { useRef, useState } from "react";

// The suggested citation, with a button that copies it.
export function CopyCite({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "selected">("idle");
  const ref = useRef<HTMLSpanElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      // Clipboard refused: select the text so it can be copied by hand.
      const range = document.createRange();
      range.selectNodeContents(ref.current!);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      setState("selected");
    }
    setTimeout(() => setState("idle"), 2000);
  }
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-mono text-[11px] tracking-[0.08em] text-[#77777c] uppercase">Cite</span>
      <span ref={ref} className="font-mono text-[12px] leading-relaxed text-[#aeada7] select-all">{text}</span>
      <button
        type="button"
        onClick={copy}
        className="font-mono text-[12px] text-[#8ea4f5] hover:text-[#e8e7e2]"
        aria-live="polite"
      >
        {state === "copied" ? "Copied ✓" : state === "selected" ? "Selected: press ⌘C" : "Copy"}
      </button>
    </div>
  );
}
