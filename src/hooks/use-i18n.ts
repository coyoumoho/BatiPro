"use client";

import { useCallback } from "react";
import { useAppStore } from "@/lib/store";
import { translate, getDir, type Language } from "@/lib/i18n";

export function useI18n() {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language]
  );

  return { t, language, setLanguage, dir: getDir(language), isRTL: language === "ar" };
}

export type { Language };
