"use client";

import { HardHat, Settings, ShieldCheck, LogOut, PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ConnectionStatus } from "@/components/connection-status";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function Header() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const logoutAdmin = useAppStore((s) => s.logoutAdmin);
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center gap-2 px-3 sm:px-6">
        {/* Logo */}
        <button
          onClick={() => setView(isAdmin ? "admin" : "dashboard")}
          className="flex items-center gap-2.5 me-1"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <HardHat className="h-5 w-5" />
          </div>
          <div className="hidden sm:flex flex-col items-start leading-none">
            <span className="text-base font-bold tracking-tight">{t("app.name")}</span>
            <span className="text-[10px] text-muted-foreground">{t("app.tagline")}</span>
          </div>
        </button>

        <div className="flex-1" />

        <ConnectionStatus />

        <LanguageSwitcher />

        <ThemeToggle />

        {/* User / admin menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarFallback className={isAdmin ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}>
                  {isAdmin ? <ShieldCheck className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[200px]">
            {isAdmin ? (
              <>
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  {t("admin.role.admin")}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setView("admin")} className="gap-2 cursor-pointer">
                  <ShieldCheck className="h-4 w-4" /> {t("admin.title")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("dashboard")} className="gap-2 cursor-pointer">
                  <PanelLeft className="h-4 w-4" /> {t("admin.backToApp")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("settings")} className="gap-2 cursor-pointer">
                  <Settings className="h-4 w-4" /> {t("nav.settings")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logoutAdmin} className="gap-2 cursor-pointer text-destructive focus:text-destructive">
                  <LogOut className="h-4 w-4" /> {t("nav.logout")}
                </DropdownMenuItem>
              </>
            ) : (
              <>
                <DropdownMenuLabel className="text-xs text-muted-foreground">{t("nav.admin")}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setView("dashboard")} className="gap-2 cursor-pointer">
                  <PanelLeft className="h-4 w-4" /> {t("nav.dashboard")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("admin-login")} className="gap-2 cursor-pointer">
                  <ShieldCheck className="h-4 w-4" /> {t("nav.admin")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("settings")} className="gap-2 cursor-pointer">
                  <Settings className="h-4 w-4" /> {t("nav.settings")}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
