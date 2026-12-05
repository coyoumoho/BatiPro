"use client";

import { useState } from "react";
import { Lock, KeyRound, ShieldCheck, Loader2, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/hooks/use-i18n";
import { apiRequest } from "@/hooks/use-fetch";
import { toast } from "sonner";

/**
 * Security & Credentials panel for the Admin Dashboard.
 *
 * Allows the verified administrator to:
 * 1. Verify their current passcode (test that it works)
 * 2. Update the passcode to a new secure string
 *
 * The passcode is stored as a sha256 hash in the AppSetting table.
 */
export function SecurityPanel() {
  const { t } = useI18n();
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verified, setVerified] = useState(false);

  const handleVerify = async () => {
    if (!currentPass) return;
    setLoading(true);
    // Attempt a login with the current passcode to verify it.
    const res = await apiRequest("/api/admin/login", "POST", {
      email: "touilebabdelmounim74@gmail.com",
      password: currentPass,
    });
    setLoading(false);
    if (res.ok) {
      setVerified(true);
      toast.success(t("security.verified"));
    } else {
      setVerified(false);
      toast.error(t("security.verifyFailed"));
    }
  };

  const handleUpdate = async () => {
    if (!currentPass || !newPass) {
      toast.error(t("security.fillAll"));
      return;
    }
    if (newPass.length < 4) {
      toast.error(t("security.tooShort"));
      return;
    }
    if (newPass !== confirmPass) {
      toast.error(t("security.mismatch"));
      return;
    }
    setLoading(true);
    const res = await apiRequest("/api/admin/login", "PATCH", {
      currentPasscode: currentPass,
      newPasscode: newPass,
    });
    setLoading(false);
    if (res.ok) {
      toast.success(t("security.updated"));
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
      setVerified(false);
    } else {
      const err = (res.data as { error?: string })?.error || "error";
      if (err === "mismatch") toast.error(t("security.currentWrong"));
      else if (err === "weak") toast.error(t("security.tooShort"));
      else toast.error(t("security.updateFailed"));
    }
  };

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          {t("security.title")}
        </CardTitle>
        <CardDescription>{t("security.desc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current passcode verification */}
        <div className="space-y-2">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
            {t("security.current")}
          </Label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Lock className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type={showCurrent ? "text" : "password"}
                value={currentPass}
                onChange={(e) => { setCurrentPass(e.target.value); setVerified(false); }}
                placeholder="••••••"
                className="ps-9 pe-9"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Button variant="outline" onClick={handleVerify} disabled={loading || !currentPass} className="gap-1.5 shrink-0">
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              {t("security.verify")}
            </Button>
          </div>
          {verified && (
            <p className="text-xs text-success flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> {t("security.verifiedNote")}
            </p>
          )}
        </div>

        {/* New passcode */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">{t("security.newPasscode")}</Label>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type={showNew ? "text" : "password"}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder={t("security.newPlaceholder")}
              className="ps-9 pe-9"
            />
            <button
              type="button"
              onClick={() => setShowNew(!showNew)}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Confirm new passcode */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">{t("security.confirm")}</Label>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type={showNew ? "text" : "password"}
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder={t("security.confirmPlaceholder")}
              className="ps-9"
            />
          </div>
          {confirmPass && newPass && confirmPass !== newPass && (
            <p className="text-xs text-destructive">{t("security.mismatch")}</p>
          )}
        </div>

        <Button
          onClick={handleUpdate}
          disabled={loading || !currentPass || !newPass || newPass !== confirmPass}
          className="w-full gap-1.5"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          {t("security.update")}
        </Button>

        <p className="text-xs text-muted-foreground text-center">
          {t("security.hint")}
        </p>
      </CardContent>
    </Card>
  );
}
