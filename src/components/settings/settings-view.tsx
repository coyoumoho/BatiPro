"use client";

import { useState } from "react";
import {
  ArrowLeft, Sun, Moon, Languages, Database, Trash2, RotateCw,
  RefreshCw, Loader2, AlertTriangle, Palette, Wifi, ShieldCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useTheme } from "next-themes";
import { LANGUAGES, type Language } from "@/lib/i18n";
import { apiRequest } from "@/hooks/use-fetch";
import { relativeTime } from "@/lib/format";
import { useOfflineSync } from "@/lib/sync";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

export function SettingsView() {
  const setView = useAppStore((s) => s.setView);
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const online = useAppStore((s) => s.online);
  const pendingSync = useAppStore((s) => s.pendingSync);
  const lastSync = useAppStore((s) => s.lastSync);
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const { flush } = useOfflineSync();

  const [clearOpen, setClearOpen] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [clearLoading, setClearLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const doClear = async () => {
    setClearLoading(true);
    const res = await apiRequest("/api/demo/clear", "POST", {}, {
      onError: () => toast.error(t("toast.error")),
    });
    setClearLoading(false);
    if (res.ok) {
      toast.success(t("toast.demoCleared"));
      setClearOpen(false);
    }
  };

  const doRestore = async () => {
    setRestoreLoading(true);
    const res = await apiRequest("/api/demo/seed", "POST", {}, {
      onError: () => toast.error(t("toast.error")),
    });
    setRestoreLoading(false);
    if (res.ok) {
      const counts = (res.data as { counts?: Record<string, number> })?.counts;
      toast.success(t("toast.demoRestored"));
      setRestoreOpen(false);
    }
  };

  const forceSync = async () => {
    setSyncing(true);
    await flush();
    setSyncing(false);
    toast.success(t("toast.syncComplete"));
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => setView("dashboard")} className="h-9 w-9">
          <ArrowLeft className="h-4 w-4 rtl-flip" />
        </Button>
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{t("settings.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("settings.subtitle")}</p>
        </div>
      </div>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Palette className="h-4 w-4 text-primary" /> {t("settings.appearance")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Theme */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("settings.theme")}</Label>
            <RadioGroup
              value={theme || "dark"}
              onValueChange={(v) => setTheme(v as string)}
              className="grid grid-cols-2 gap-3 max-w-md"
            >
              <Label htmlFor="theme-light" className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer ${theme === "light" ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}>
                <RadioGroupItem value="light" id="theme-light" className="sr-only" />
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white border text-amber-500">
                  <Sun className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium">{t("settings.theme.light")}</div>
                </div>
              </Label>
              <Label htmlFor="theme-dark" className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer ${theme === "dark" ? "border-primary bg-primary/5" : "hover:bg-muted/50"}`}>
                <RadioGroupItem value="dark" id="theme-dark" className="sr-only" />
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-900 border text-amber-400">
                  <Moon className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-medium">{t("settings.theme.dark")}</div>
                </div>
              </Label>
            </RadioGroup>
          </div>

          {/* Language */}
          <div className="space-y-2">
            <Label className="text-sm font-medium flex items-center gap-2">
              <Languages className="h-4 w-4" /> {t("settings.language")}
            </Label>
            <div className="grid grid-cols-3 gap-2 max-w-md">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setLanguage(l.code as Language)}
                  className={`flex flex-col items-center justify-center rounded-lg border p-3 cursor-pointer transition-colors ${
                    language === l.code ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                  }`}
                >
                  <span className="text-sm font-bold">{l.flag}</span>
                  <span className="text-xs text-muted-foreground mt-0.5">{l.label}</span>
                </button>
              ))}
            </div>
            {language === "ar" && (
              <p className="text-xs text-muted-foreground">RTL layout enabled</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Sync status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Wifi className="h-4 w-4 text-primary" /> {t("settings.syncStatus")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{t("settings.connection")}</span>
            <span className={`text-sm font-medium flex items-center gap-1.5 ${online ? "text-success" : "text-destructive"}`}>
              <span className={`h-2 w-2 rounded-full ${online ? "bg-success" : "bg-destructive"}`} />
              {online ? t("app.online") : t("app.offline")}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{t("settings.pendingItems")}</span>
            <span className="text-sm font-medium">{pendingSync}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{t("app.lastSync")}</span>
            <span className="text-sm font-medium">{lastSync ? relativeTime(lastSync, language) : t("misc.never")}</span>
          </div>
          <Button variant="outline" size="sm" onClick={forceSync} disabled={syncing || !online || pendingSync === 0} className="gap-1.5 w-full sm:w-auto">
            {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {t("settings.forceSync")}
          </Button>
        </CardContent>
      </Card>

      {/* Data Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" /> {t("settings.backupRestore")}
          </CardTitle>
          <CardDescription>{t("settings.dataManagement")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Clear demo data */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border p-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-destructive" />
                <h3 className="text-sm font-semibold">{t("settings.clearDemo")}</h3>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{t("settings.clearDemoDesc")}</p>
            </div>
            <Button variant="outline" onClick={() => setClearOpen(true)} className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/5 shrink-0">
              <Trash2 className="h-4 w-4" /> {t("settings.clearDemo")}
            </Button>
          </div>

          {/* Restore sample data */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border p-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <RotateCw className="h-4 w-4 text-primary" />
                <h3 className="text-sm font-semibold">{t("settings.restoreSample")}</h3>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{t("settings.restoreSampleDesc")}</p>
            </div>
            <Button onClick={() => setRestoreOpen(true)} className="gap-1.5 shrink-0">
              <RotateCw className="h-4 w-4" /> {t("settings.restoreSample")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Clear confirm */}
      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" /> {t("settings.clearConfirm")}
            </AlertDialogTitle>
            <AlertDialogDescription>{t("settings.clearWarning")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={clearLoading}>{t("settings.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={doClear}
              disabled={clearLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {clearLoading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <Trash2 className="h-4 w-4 me-1.5" />}
              {t("settings.clearDemo")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Restore confirm */}
      <AlertDialog open={restoreOpen} onOpenChange={setRestoreOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <RotateCw className="h-5 w-5 text-primary" /> {t("settings.restoreConfirm")}
            </AlertDialogTitle>
            <AlertDialogDescription>{t("settings.restoreWarning")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={restoreLoading}>{t("settings.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={doRestore} disabled={restoreLoading}>
              {restoreLoading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : <RotateCw className="h-4 w-4 me-1.5" />}
              {t("settings.restoreSample")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
