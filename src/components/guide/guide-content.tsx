"use client";

import {
  Building2, HardHat, Package, FileCheck, Sparkles, Calculator,
  FileText, Database, BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { DuotoneIcon } from "@/components/shared/duotone-icon";

export function GuideContent() {
  const { t } = useI18n();
  const setView = useAppStore((s) => s.setView);
  const markGuideSeen = useAppStore((s) => s.markGuideSeen);

  const sections = [
    { icon: Building2, title: t("guide.section1"), desc: t("guide.s1d"), view: "projects" as const, color: "navy" as const },
    { icon: HardHat, title: t("guide.section2"), desc: t("guide.s2d"), view: "workforce" as const, color: "orange" as const },
    { icon: Package, title: t("guide.section3"), desc: t("guide.s3d"), view: "materials" as const, color: "orange" as const },
    { icon: FileCheck, title: t("guide.section4"), desc: t("guide.s4d"), view: "checks" as const, color: "navy" as const },
    { icon: Sparkles, title: t("guide.section5"), desc: t("guide.s5d"), view: null, color: "orange" as const },
    { icon: Calculator, title: t("guide.section6"), desc: t("guide.s6d"), view: "tools" as const, color: "navy" as const },
    { icon: FileText, title: t("guide.section7"), desc: t("guide.s7d"), view: "documents" as const, color: "orange" as const },
    { icon: Database, title: t("guide.section8"), desc: t("guide.s8d"), view: "settings" as const, color: "navy" as const },
  ];

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <CardContent className="p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold">{t("guide.title")}</h2>
              <p className="text-sm text-muted-foreground mt-1">{t("guide.intro")}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid sm:grid-cols-2 gap-3">
        {sections.map((s, i) => {
          const Icon = s.icon;
          return (
            <Card key={i} className={s.view ? "hover:shadow-md transition-shadow cursor-pointer" : ""}>
              <CardHeader className="pb-2">
                <div className="flex items-center gap-2.5">
                  <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${s.color === "orange" ? "bg-primary/10 text-primary" : "bg-navy/10 text-navy"}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <CardTitle className="text-sm">{s.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
                {s.view && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="mt-2 h-7 text-xs gap-1 px-0 hover:bg-transparent"
                    onClick={() => { setView(s.view!); markGuideSeen(); }}
                  >
                    {t("dash.viewAll")} →
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex justify-center pt-2">
        <Button onClick={markGuideSeen}>{t("guide.gotIt")}</Button>
      </div>
    </div>
  );
}
