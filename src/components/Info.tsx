// An "i" in a circle that opens a short card of plain sentences on hover, keyboard focus or tap.
// It is built from inline elements only, so it can sit inside a heading or a paragraph.
export function Info({ lines, align = "left" }: { lines: React.ReactNode[]; align?: "left" | "right" }) {
  return (
    <span className="group/info relative inline-block align-baseline">
      <button
        type="button"
        aria-label="More about this"
        className="inline-flex size-[17px] translate-y-[1px] cursor-help items-center justify-center rounded-full border border-current font-serif text-[11.5px] leading-none font-normal text-ink-faint italic hover:text-ink focus-visible:text-ink"
      >
        i
      </button>
      {/* The padding bridges the gap to the card, so the pointer can move onto it without closing it. */}
      <span
        role="tooltip"
        className={`absolute top-full z-40 hidden w-[min(22rem,86vw)] pt-2 group-focus-within/info:block group-hover/info:block ${align === "right" ? "right-0" : "-left-2"}`}
      >
        <span className="block space-y-2 rounded-[3px] border border-white/10 bg-[#141414] px-3.5 pt-2.5 pb-3 text-left text-[13px] leading-snug font-normal tracking-normal normal-case text-[#cfcec8] shadow-[0_8px_30px_rgba(0,0,0,0.22)] [&_a]:text-[#9fb4ff] [&_a]:hover:underline">
          {lines.filter(Boolean).map((l, i) => <span key={i} className="block">{l}</span>)}
        </span>
      </span>
    </span>
  );
}
