"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Lock, Mail, ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { apiRequest } from "@/hooks/use-fetch";
import { toast } from "sonner";

export function AdminLoginView() {
  const setView = useAppStore((s) => s.setView);
  const loginAdmin = useAppStore((s) => s.loginAdmin);
  const { t } = useI18n();
  const [email, setEmail] = useState("admin@builddesk.com");
  const [password, setPassword] = useState("admin123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await apiRequest("/api/admin/login", "POST", { email, password });
    setLoading(false);
    if (res.ok && res.data && typeof res.data === "object" && "admin" in res.data) {
      const admin = (res.data as { admin: { email: string; name: string } }).admin;
      loginAdmin(admin.email);
      toast.success(t("toast.loginSuccess"));
    } else {
      setError(t("admin.login.error"));
      toast.error(t("admin.login.error"));
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Button variant="ghost" size="sm" onClick={() => setView("dashboard")} className="gap-1.5 mb-4 text-muted-foreground">
          <ArrowLeft className="h-4 w-4 rtl-flip" /> {t("admin.login.back")}
        </Button>
        <Card className="border-2 shadow-lg">
          <CardHeader className="space-y-3 text-center pb-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
              <ShieldCheck className="h-7 w-7" />
            </div>
            <div>
              <CardTitle className="text-xl">{t("admin.login.title")}</CardTitle>
              <CardDescription className="mt-1">{t("admin.login.subtitle")}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">{t("admin.login.email")}</Label>
                <div className="relative">
                  <Mail className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="ps-9"
                    placeholder="admin@builddesk.com"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{t("admin.login.password")}</Label>
                <div className="relative">
                  <Lock className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="ps-9"
                    placeholder="••••••••"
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

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                <span className="ms-1.5">{t("admin.login.button")}</span>
              </Button>
            </form>

            <div className="mt-4 rounded-md bg-muted/60 px-3 py-2 text-center text-xs text-muted-foreground">
              {t("admin.login.hint")}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
