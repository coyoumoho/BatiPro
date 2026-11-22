"use client";

import { useState } from "react";
import {
  HardHat, ShieldCheck, Lock, Mail,
  Loader2, AlertCircle, ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAppStore, type CurrentUser } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { apiRequest } from "@/hooks/use-fetch";
import { toast } from "sonner";

/**
 * Dedicated Admin Portal — a secure, separate routing flow.
 *
 * This component is NOT linked from the main UI. It is accessible only via
 * the `?portal=admin` query parameter. Hardcoded Super Admin credentials
 * are validated server-side and never exposed in the UI.
 */
export function AdminPortal() {
  const { t } = useI18n();
  const signIn = useAppStore((s) => s.signIn);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError(t("auth.error.missing")); return; }
    setLoading(true); setError(null);
    const res = await apiRequest("/api/admin/login", "POST", { email, password });
    setLoading(false);
    if (res.ok && res.data && typeof res.data === "object" && "user" in res.data) {
      const user = (res.data as { user: CurrentUser }).user;
      signIn(user);
      toast.success(t("auth.success.admin"));
      // Clean the URL — remove the query param after successful auth
      if (typeof window !== "undefined" && window.history) {
        window.history.replaceState({}, "", "/");
      }
    } else {
      setError(t("auth.error.invalid"));
      toast.error(t("auth.error.invalid"));
    }
  };

  const backToUserLogin = () => {
    if (typeof window !== "undefined" && window.history) {
      window.history.replaceState({}, "", "/");
      // Force a reload to render the user login screen
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-navy/10 via-background to-primary/5">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy text-primary shadow-sm">
            <HardHat className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-base font-bold tracking-tight">{t("app.name")}</span>
            <span className="text-[10px] text-muted-foreground">{t("app.tagline")}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>

      {/* Admin portal card */}
      <div className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-md">
          <button
            onClick={backToUserLogin}
            className="flex items-center gap-1.5 mb-4 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4 rtl-flip" />
            {t("auth.tab.signin")}
          </button>

          <div className="text-center mb-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg mb-4">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{t("auth.admin.portal")}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t("auth.admin.subtitle")}</p>
          </div>

          <form onSubmit={handleAdmin} className="space-y-4 bg-card border-2 border-primary/30 rounded-xl p-5 shadow-lg">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("auth.email")}</Label>
              <div className="relative">
                <Mail className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  className="ps-9"
                  autoComplete="email"
                  required
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("auth.password")}</Label>
              <div className="relative">
                <Lock className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="ps-9"
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>
            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
                <AlertCircle className="h-4 w-4 shrink-0" /> {error}
              </div>
            )}
            <Button type="submit" className="w-full gap-1.5" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
              <span className="ms-1.5">{t("auth.admin.button")}</span>
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground mt-4">
            {t("auth.admin.hint")}
          </p>
        </div>
      </div>

      <div className="text-center py-4 text-xs text-muted-foreground">
        © {new Date().getFullYear()} {t("app.name")} · {t("app.tagline")}
      </div>
    </div>
  );
}
