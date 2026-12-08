"use client";

import { useState } from "react";

// Buttons under each of the strangest sentences: post it on X, or share the
// link (on phones, the system share sheet; WhatsApp and Messages show the card).
export function ShareSentence({ text, who, path }: { text: string; who: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const url = `https://humanitys-first-exam.vercel.app${path}`;
  const quote = `“${text}” — ${who}`;
  const tweet = `https://x.com/intent/post?text=${encodeURIComponent(quote)}&url=${encodeURIComponent(url)}`;

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: "The strangest sentences", text: quote, url });
      } catch {
        // Closed the share sheet.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  const btn = "font-mono text-[12px] text-ink-faint hover:text-ink";
  return (
    <span className="ml-3 inline-flex gap-3 align-baseline">
      <a href={tweet} target="_blank" rel="noopener noreferrer" className={btn}>Post on X</a>
      <button type="button" onClick={share} className={btn} aria-live="polite">
        {copied ? "Link copied ✓" : "Share"}
      </button>
      <a href={`${path}/opengraph-image`} target="_blank" className={btn}>Card</a>
    </span>
  );
}
