"use client";

import { useLayoutEffect } from "react";

// Shows the page in dark mode whatever the system or saved setting. The theme
// toggle still works while on the page. On leaving, the saved setting (or the
// system setting) returns. A full page load is handled before paint by the
// script in app/layout.tsx, which lists the same pages in DARK_PATHS.

export function ForceDark() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = "dark";
    return () => {
      let saved: string | null = null;
      try {
        saved = localStorage.getItem("theme");
      } catch {}
      if (saved === "light" || saved === "dark") root.dataset.theme = saved;
      else delete root.dataset.theme;
    };
  }, []);
  return null;
}
