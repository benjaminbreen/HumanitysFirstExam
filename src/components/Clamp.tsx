"use client";

import { useState } from "react";

// Long text cut to a few lines, with a toggle to read the rest.
export function Clamp({ children, long, lines = 6 }: { children: React.ReactNode; long: boolean; lines?: number }) {
  const [open, setOpen] = useState(false);
  if (!long) return <>{children}</>;
  return (
    <>
      <div style={open ? undefined : { WebkitLineClamp: lines, display: "-webkit-box", WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {children}
      </div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="mt-1 font-mono text-[11.5px] text-modern hover:underline">
        {open ? "Less" : "Full passage"}
      </button>
    </>
  );
}
