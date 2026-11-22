"use client";

import { useState } from "react";
import { CalendarPlus, Loader2 } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useI18n } from "@/hooks/use-i18n";
import { apiRequest } from "@/hooks/use-fetch";
import { toast } from "sonner";
import { formatDate, addDays } from "@/lib/format";

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  teamRole?: string;
  status: string;
  licenseTier: string;
  trialEndsAt: string | null;
  expiresAt: string | null;
  phone: string | null;
  company: string | null;
}

export function ExtendTrialDialog({
  user, open, onOpenChange, onDone,
}: {
  user: User | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<"7" | "14" | "30" | "custom">("14");
  const [customDays, setCustomDays] = useState("");
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const currentExp = user.trialEndsAt || user.expiresAt;
  const baseDate = currentExp && new Date(currentExp).getTime() > Date.now() ? new Date(currentExp) : new Date();
  const days = mode === "custom" ? parseInt(customDays, 10) : parseInt(mode, 10);
  const validDays = Number.isFinite(days) && days > 0 ? days : 0;
  const newExp = validDays > 0 ? addDays(baseDate, validDays) : null;

  const submit = async () => {
    if (validDays <= 0) return;
    setLoading(true);
    const res = await apiRequest(`/api/users/${user.id}/trial`, "POST", { days: validDays }, {
      onError: () => toast.error(t("toast.error")),
    });
    setLoading(false);
    if (res.ok) {
      toast.success(t("toast.trialExtended", { days: validDays }));
      onOpenChange(false);
      onDone();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarPlus className="h-5 w-5 text-primary" /> {t("trial.title")}
          </DialogTitle>
          <DialogDescription>{t("trial.subtitle")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md bg-muted/60 px-3 py-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("trial.current")}</span>
              <span className="font-medium">{currentExp ? formatDate(currentExp) : t("misc.never")}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-muted-foreground">{t("trial.new")}</span>
              <span className="font-bold text-primary">{newExp ? formatDate(newExp) : "—"}</span>
            </div>
          </div>

          <RadioGroup value={mode} onValueChange={(v) => setMode(v as typeof mode)} className="grid grid-cols-3 gap-2">
            {(["7", "14", "30"] as const).map((d) => (
              <Label
                key={d}
                htmlFor={`trial-${d}`}
                className={`flex flex-col items-center justify-center rounded-md border p-3 cursor-pointer transition-colors ${
                  mode === d ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                }`}
              >
                <RadioGroupItem value={d} id={`trial-${d}`} className="sr-only" />
                <span className="text-2xl font-bold">{d}</span>
                <span className="text-xs text-muted-foreground">{t("misc.days")}</span>
              </Label>
            ))}
          </RadioGroup>

          <div className="space-y-2">
            <Label htmlFor="custom-days">{t("trial.custom")}</Label>
            <Input
              id="custom-days"
              type="number"
              min={1}
              value={customDays}
              onChange={(e) => { setCustomDays(e.target.value); setMode("custom"); }}
              placeholder={t("trial.customPlaceholder")}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            {t("trial.cancel")}
          </Button>
          <Button onClick={submit} disabled={loading || validDays <= 0}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />}
            <span className="ms-1.5">{t("trial.confirm")}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function UpdateLicenseDialog({
  user, open, onOpenChange, onDone,
}: {
  user: User | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  // Initialize from the user; parent remounts via key when the target user changes.
  const [tier, setTier] = useState<string>(user?.licenseTier || "trial");
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const tiers = [
    { value: "trial", label: t("admin.license.trial"), desc: "14-day evaluation" },
    { value: "monthly", label: t("admin.license.monthly"), desc: "30-day cycle" },
    { value: "annual", label: t("admin.license.annual"), desc: "365-day cycle" },
    { value: "lifetime", label: t("admin.license.lifetime"), desc: "No expiration" },
  ];

  const submit = async () => {
    setLoading(true);
    const res = await apiRequest(`/api/users/${user.id}/license`, "POST", { tier }, {
      onError: () => toast.error(t("toast.error")),
    });
    setLoading(false);
    if (res.ok) {
      toast.success(t("toast.licenseUpdated", { tier: t(`admin.license.${tier}`) }));
      onOpenChange(false);
      onDone();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("license.title")}</DialogTitle>
          <DialogDescription>{t("license.subtitle")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-md bg-muted/60 px-3 py-2 text-sm">
            <span className="text-muted-foreground">{t("license.current")}: </span>
            <span className="font-medium capitalize">{t(`admin.license.${user.licenseTier}`)}</span>
          </div>
          <RadioGroup value={tier} onValueChange={setTier} className="grid grid-cols-2 gap-2">
            {tiers.map((tt) => (
              <Label
                key={tt.value}
                htmlFor={`lic-${tt.value}`}
                className={`flex flex-col items-start rounded-md border p-3 cursor-pointer transition-colors ${
                  tier === tt.value ? "border-primary bg-primary/5" : "hover:bg-muted/50"
                }`}
              >
                <RadioGroupItem value={tt.value} id={`lic-${tt.value}`} className="sr-only" />
                <span className="font-semibold">{tt.label}</span>
                <span className="text-xs text-muted-foreground">{tt.desc}</span>
              </Label>
            ))}
          </RadioGroup>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            {t("license.cancel")}
          </Button>
          <Button onClick={submit} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : null}
            {t("license.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteUserDialog({
  user, open, onOpenChange, onDone,
}: {
  user: User | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const [confirmEmail, setConfirmEmail] = useState("");
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const matches = confirmEmail.trim().toLowerCase() === user.email.trim().toLowerCase();

  const submit = async () => {
    if (!matches) return;
    setLoading(true);
    const res = await apiRequest(`/api/users/${user.id}`, "DELETE", undefined, {
      onError: () => toast.error(t("toast.error")),
    });
    setLoading(false);
    if (res.ok) {
      toast.success(t("toast.userDeleted"));
      onOpenChange(false);
      setConfirmEmail("");
      onDone();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setConfirmEmail(""); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-destructive">{t("delete.title")}</DialogTitle>
          <DialogDescription>{t("delete.warning")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t("admin.col.user")}</span>
              <span className="font-medium">{user.name}</span>
            </div>
            <div className="flex justify-between mt-1">
              <span className="text-muted-foreground">{t("admin.login.email")}</span>
              <span className="font-medium">{user.email}</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-email">{t("delete.confirmLabel")}</Label>
            <Input
              id="confirm-email"
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              placeholder={t("delete.confirmPlaceholder")}
              autoComplete="off"
            />
            {!matches && confirmEmail.length > 0 && (
              <p className="text-xs text-destructive">{t("delete.mismatch")}</p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            {t("delete.cancel")}
          </Button>
          <Button variant="destructive" onClick={submit} disabled={loading || !matches}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin me-1.5" /> : null}
            {t("delete.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
