"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { getDir } from "@/lib/i18n";

/**
 * Syncs the <html> dir and lang attributes with the selected language.
 * Handles strict RTL layout for Arabic.
 */
export function LangDirSync() {
  const language = useAppStore((s) => s.language);
  const dir = getDir(language);

  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("dir", dir);
    html.setAttribute("lang", language);
  }, [language, dir]);

  return null;
}
