"use client";

import { HardHat, ShieldCheck } from "lucide-react";
import { useI18n } from "@/hooks/use-i18n";
import { useAppStore } from "@/lib/store";

export function Footer() {
  const { t } = useI18n();
  const online = useAppStore((s) => s.online);
  return (
    <footer className="mt-auto border-t border-border bg-background/80 backdrop-blur">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 py-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <HardHat className="h-3.5 w-3.5 text-primary" />
          <span className="font-medium">{t("app.name")}</span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">{t("app.tagline")}</span>
        </div>
        <div className="flex items-center gap-3">
          {/* Dedicated Admin Portal link — persistent across all views */}
          <a
            href="/?portal=admin"
            className="flex items-center gap-1 text-muted-foreground hover:text-primary transition-colors"
            aria-label={t("auth.admin.portal")}
          >
            <ShieldCheck className="h-3 w-3" />
            <span>{t("auth.admin.portal")}</span>
          </a>
          <span className="hidden sm:inline">·</span>
          <span className="flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${online ? "bg-success" : "bg-destructive"}`} />
            {online ? t("app.online") : t("app.offline")}
          </span>
          <span className="hidden sm:inline">·</span>
          <span>© {new Date().getFullYear()} {t("app.name")}</span>
        </div>
      </div>
    </footer>
  );
}
