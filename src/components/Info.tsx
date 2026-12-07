// A small "About this page" control. It opens on hover, or on a tap or keypress (it is a
// <details> element, so it needs no JavaScript), and shows a short card of plain sentences:
// what is draft, who sorted the answers, how far a share could move by chance.
export function Info({ label = "About this page", children }: { label?: string; children: React.ReactNode }) {
  return (
    <details className="group relative inline-block">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-ink-soft select-none hover:text-ink [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="inline-flex size-[17px] items-center justify-center rounded-full border border-current font-serif text-[11.5px] leading-none italic">i</span>
        {label}
      </summary>
      {/* The padding bridges the gap to the card, so the pointer can move onto it without closing it. */}
      <div className="absolute top-full left-0 z-30 hidden w-[min(26rem,86vw)] pt-2 group-open:block group-hover:block">
        <div className="space-y-2.5 border border-rule bg-bg p-4 text-[14px] leading-relaxed text-ink-soft shadow-[0_6px_24px_rgba(0,0,0,0.12)]">
          {children}
        </div>
      </div>
    </details>
  );
}
