"use client";

import { useState } from "react";
import {
  HardHat, ShieldCheck, Lock, Mail, User as UserIcon, Building2,
  Loader2, AlertCircle, ArrowRight, Sparkles, CheckCircle2,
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

type Mode = "signin" | "signup" | "admin";

export function UnifiedLogin() {
  const { t } = useI18n();
  const signIn = useAppStore((s) => s.signIn);
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => { setError(null); };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setError(t("auth.error.missing")); return; }
    setLoading(true); setError(null);
    const res = await apiRequest("/api/auth/login", "POST", { email, password });
    setLoading(false);
    if (res.ok && res.data && typeof res.data === "object" && "user" in res.data) {
      const user = (res.data as { user: CurrentUser }).user;
      signIn(user);
      toast.success(t("auth.success.login", { name: user.name }));
    } else {
      const err = (res.data as { error?: string })?.error || res.error || "invalid";
      setError(mapError(err, t));
      toast.error(mapError(err, t));
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password) { setError(t("auth.error.missing")); return; }
    if (password.length < 6) { setError(t("auth.error.weak")); return; }
    setLoading(true); setError(null);
    const res = await apiRequest("/api/auth/signup", "POST", { name, email, password, company });
    setLoading(false);
    if (res.ok && res.data && typeof res.data === "object" && "user" in res.data) {
      const user = (res.data as { user: CurrentUser }).user;
      signIn(user);
      toast.success(t("auth.success.signup", { name: user.name }));
    } else {
      const err = (res.data as { error?: string })?.error || res.error || "server";
      setError(mapError(err, t));
      toast.error(mapError(err, t));
    }
  };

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
    } else {
      setError(t("auth.error.invalid"));
      toast.error(t("auth.error.invalid"));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-navy/5 via-background to-primary/5">
      {/* Top bar: language + theme only */}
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

      {/* Main login card */}
      <div className="flex-1 flex items-center justify-center px-4 py-6">
        <div className="w-full max-w-md">
          {/* Brand header */}
          <div className="text-center mb-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-navy text-primary shadow-lg mb-4">
              <HardHat className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{t("auth.title")}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t("auth.subtitle")}</p>
          </div>

          {/* Mode tabs */}
          {mode !== "admin" ? (
            <div className="flex gap-1 p-1 bg-muted rounded-lg mb-4">
              <button
                onClick={() => { setMode("signin"); reset(); }}
                className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${mode === "signin" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t("auth.tab.signin")}
              </button>
              <button
                onClick={() => { setMode("signup"); reset(); }}
                className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${mode === "signup" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t("auth.tab.signup")}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between mb-4 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-primary">{t("auth.admin.portal")}</span>
              </div>
              <button onClick={() => { setMode("signin"); reset(); }} className="text-xs text-muted-foreground hover:text-foreground">
                ← {t("auth.tab.signin")}
              </button>
            </div>
          )}

          {/* Forms */}
          {mode === "signin" && (
            <form onSubmit={handleSignIn} className="space-y-4 bg-card border rounded-xl p-5 shadow-sm">
              <Field icon={<Mail />} label={t("auth.email")}>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.emailPlaceholder")} className="ps-9" required />
              </Field>
              <Field icon={<Lock />} label={t("auth.password")}>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("auth.passwordPlaceholder")} className="ps-9" required />
              </Field>
              {error && <ErrorBanner msg={error} />}
              <Button type="submit" className="w-full gap-1.5" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4 rtl-flip" />}
                {t("auth.signin.button")}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {t("auth.noAccount")}{" "}
                <button type="button" onClick={() => { setMode("signup"); reset(); }} className="text-primary font-medium hover:underline">
                  {t("auth.tab.signup")}
                </button>
              </p>
            </form>
          )}

          {mode === "signup" && (
            <form onSubmit={handleSignUp} className="space-y-4 bg-card border rounded-xl p-5 shadow-sm">
              <Field icon={<UserIcon />} label={t("auth.name")}>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("auth.namePlaceholder")} className="ps-9" required />
              </Field>
              <Field icon={<Mail />} label={t("auth.email")}>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("auth.emailPlaceholder")} className="ps-9" required />
              </Field>
              <Field icon={<Lock />} label={t("auth.password")}>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("auth.passwordPlaceholder")} className="ps-9" required />
              </Field>
              <Field icon={<Building2 />} label={t("auth.company")}>
                <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder={t("auth.companyPlaceholder")} className="ps-9" />
              </Field>
              {error && <ErrorBanner msg={error} />}
              <Button type="submit" className="w-full gap-1.5" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                {t("auth.signup.button")}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                {t("auth.haveAccount")}{" "}
                <button type="button" onClick={() => { setMode("signin"); reset(); }} className="text-primary font-medium hover:underline">
                  {t("auth.tab.signin")}
                </button>
              </p>
              <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <Sparkles className="h-3 w-3 text-primary" />
                {t("auth.demoNote")}
              </div>
            </form>
          )}

          {mode === "admin" && (
            <form onSubmit={handleAdmin} className="space-y-4 bg-card border-2 border-primary/30 rounded-xl p-5 shadow-lg">
              <div className="text-center pb-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md mb-2">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <p className="text-xs text-muted-foreground">{t("auth.admin.subtitle")}</p>
              </div>
              <Field icon={<Mail />} label={t("auth.email")}>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@..." className="ps-9" required />
              </Field>
              <Field icon={<Lock />} label={t("auth.password")}>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("auth.passwordPlaceholder")} className="ps-9" required />
              </Field>
              {error && <ErrorBanner msg={error} />}
              <Button type="submit" className="w-full gap-1.5" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                {t("auth.admin.button")}
              </Button>
              <p className="text-center text-xs text-muted-foreground">{t("auth.admin.hint")}</p>
            </form>
          )}

          {/* Divider + admin portal entry */}
          {mode !== "admin" && (
            <>
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground">{t("auth.or")}</span>
                <div className="flex-1 h-px bg-border" />
              </div>
              <button
                onClick={() => { setMode("admin"); reset(); }}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/5 py-2.5 text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
              >
                <ShieldCheck className="h-4 w-4" />
                {t("auth.admin.portal")}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center py-4 text-xs text-muted-foreground">
        © {new Date().getFullYear()} {t("app.name")} · {t("app.tagline")}
      </div>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">{label}</Label>
      <div className="relative">
        <span className="absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
        {children}
      </div>
    </div>
  );
}

function ErrorBanner({ msg }: { msg: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-md px-3 py-2">
      <AlertCircle className="h-4 w-4 shrink-0" /> {msg}
    </div>
  );
}

function mapError(err: string, t: (k: string, vars?: Record<string, string | number>) => string): string {
  switch (err) {
    case "missing": return t("auth.error.missing");
    case "invalid": return t("auth.error.invalid");
    case "weak-password": return t("auth.error.weak");
    case "exists": return t("auth.error.exists");
    case "suspended": return t("auth.error.suspended");
    case "use-admin-portal": return t("auth.error.useAdmin");
    default: return t("auth.error.server");
  }
}
