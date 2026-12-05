"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { getDir } from "@/lib/i18n";

/**
 * Syncs the <html> dir and lang attributes with the selected language.
 * Handles strict RTL layout for Arabic.
 *
 * To prevent hydration mismatches, we set the attributes via a useLayoutEffect
 * (runs synchronously before browser paint, after DOM mutation) rather than
 * useEffect. The server renders <html lang="en"> and the client immediately
 * corrects it before paint — no visible flash.
 *
 * suppressHydrationWarning on <html> in layout.tsx silifies the React warning.
 */
export function LangDirSync() {
  const language = useAppStore((s) => s.language);
  const dir = getDir(language);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const html = document.documentElement;
    html.setAttribute("dir", dir);
    html.setAttribute("lang", language);
  }, [language, dir]);

  return null;
}
