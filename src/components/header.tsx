"use client";

import { HardHat, Settings, ShieldCheck, LogOut, LayoutDashboard, User as UserIcon } from "lucide-react";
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
import { useState } from "react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function Header() {
  const view = useAppStore((s) => s.view);
  const setView = useAppStore((s) => s.setView);
  const currentUser = useAppStore((s) => s.currentUser);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const signOut = useAppStore((s) => s.signOut);
  const { t } = useI18n();
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  const initials = currentUser
    ? currentUser.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center gap-2 px-3 sm:px-6">
        {/* Logo */}
        <button
          onClick={() => setView(isAdmin ? "admin" : "dashboard")}
          className="flex items-center gap-2.5 me-1"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-primary shadow-sm">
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

        {/* User menu with universal sign-out */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full">
              <Avatar className="h-8 w-8">
                <AvatarFallback className={isAdmin ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}>
                  {isAdmin ? <ShieldCheck className="h-4 w-4" /> : <span className="text-xs font-bold">{initials}</span>}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-[220px]">
            <DropdownMenuLabel className="text-xs">
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold text-foreground">{currentUser?.name}</span>
                <span className="text-muted-foreground">{currentUser?.email}</span>
                {isAdmin && <span className="text-primary font-medium mt-0.5">{t("admin.role.admin")}</span>}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {isAdmin ? (
              <>
                <DropdownMenuItem onClick={() => setView("admin")} className="gap-2 cursor-pointer">
                  <ShieldCheck className="h-4 w-4" /> {t("admin.title")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("dashboard")} className="gap-2 cursor-pointer">
                  <LayoutDashboard className="h-4 w-4" /> {t("admin.backToApp")}
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem onClick={() => setView("dashboard")} className="gap-2 cursor-pointer">
                <LayoutDashboard className="h-4 w-4" /> {t("nav.dashboard")}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => setView("settings")} className="gap-2 cursor-pointer">
              <Settings className="h-4 w-4" /> {t("nav.settings")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => setConfirmSignOut(true)}
              className="gap-2 cursor-pointer text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" /> {t("nav.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Sign-out confirmation */}
      <AlertDialog open={confirmSignOut} onOpenChange={setConfirmSignOut}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("nav.logout")}</AlertDialogTitle>
            <AlertDialogDescription>{t("app.tagline")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("misc.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { signOut(); setConfirmSignOut(false); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <LogOut className="h-4 w-4 me-1.5" />
              {t("nav.logout")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
