"use client";

import { LayoutDashboard, Building2, HardHat, FileCheck, Package, Calculator, FileText, Users, Wrench, ListChecks, BarChart3, Search, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore, type View } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { usePermissions } from "@/hooks/use-permissions";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { canAccessView } from "@/lib/permissions";

interface NavItem {
  view: View;
  labelKey: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { view: "dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard },
  { view: "analytics", labelKey: "nav.analytics", icon: BarChart3 },
  { view: "projects", labelKey: "nav.projects", icon: Building2 },
  { view: "workforce", labelKey: "nav.workforce", icon: HardHat },
  { view: "subcontractors", labelKey: "nav.subcontractors", icon: Users },
  { view: "equipment", labelKey: "nav.equipment", icon: Wrench },
  { view: "tasks", labelKey: "nav.tasks", icon: ListChecks },
  { view: "materials", labelKey: "nav.materials", icon: Package },
  { view: "checks", labelKey: "nav.checks", icon: FileCheck },
  { view: "documents", labelKey: "nav.documents", icon: FileText },
  { view: "tools", labelKey: "nav.tools", icon: Calculator },
];

export function MainNav() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const setGlobalSearchOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const closeProject = useAppStore((s) => s.closeProject);
  const { t } = useI18n();
  const perm = usePermissions();

  const activeView: View = view === "project-detail" ? "projects" : view;

  // Filter nav items based on role permissions
  const visibleItems = NAV_ITEMS.filter((item) => canAccessView(perm, item.view));

  const handleClick = (v: View) => {
    if (v === "projects" && view === "project-detail") {
      closeProject();
    } else {
      setView(v);
    }
  };

  return (
    <div className="sticky top-16 z-30 w-full border-b border-border bg-background/80 backdrop-blur-md">
      <ScrollArea className="w-full">
        <nav className="flex items-center gap-1 px-3 sm:px-6 py-2 w-max">
          {/* Global search trigger */}
          <button
            onClick={() => setGlobalSearchOpen(true)}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors whitespace-nowrap"
            aria-label={t("search.title")}
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">{t("search.title")}</span>
          </button>
          <div className="h-5 w-px bg-border mx-1" />
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.view;
            return (
              <button
                key={item.view}
                onClick={() => handleClick(item.view)}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 sm:px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-4 w-4" />
                <span>{t(item.labelKey)}</span>
              </button>
            );
          })}
        </nav>
        <ScrollBar orientation="horizontal" className="h-1" />
      </ScrollArea>
    </div>
  );
}
