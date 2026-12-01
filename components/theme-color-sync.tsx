"use client";

import { useEffect } from "react";
import { applyThemeColor } from "@/lib/theme/theme-color";
import { readThemePreference } from "@/lib/theme/preferences";

/**
 * Keeps the status-bar / browser tint on the theme the reader chose in
 * Settings (lib/theme/theme-color.ts). Runs after hydration, and again
 * whenever Next.js swaps the theme-color metas in <head> (it re-renders the
 * viewport metadata on navigation). Settings applies a change itself, via
 * setThemePreference(). Renders no DOM.
 */
export function ThemeColorSync() {
  useEffect(() => {
    const apply = () => applyThemeColor(readThemePreference());
    apply();
    const observer = new MutationObserver((records) => {
      const added = records.some((r) =>
        [...r.addedNodes].some(
          (n) => n instanceof HTMLMetaElement && n.name === "theme-color",
        ),
      );
      if (added) apply();
    });
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
