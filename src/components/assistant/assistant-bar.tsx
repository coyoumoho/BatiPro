"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Sparkles, Send, Loader2, Check, X, Bot, User as UserIcon,
  TrendingUp, FileCheck, HardHat, Calendar, Wallet, AlertTriangle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { apiRequest } from "@/hooks/use-fetch";
import { formatCurrency } from "@/lib/format";

interface AssistantAction {
  type: "add_worker" | "mark_attendance" | "query_profit" | "list_overdue_checks" | "info";
  trade?: string;
  name?: string;
  projectName?: string;
  projectId?: string;
  dailyRate?: number;
  status?: string;
  date?: string;
  message?: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  action?: AssistantAction;
  result?: string;
  pending?: boolean;
}

const TRADE_LABELS: Record<string, string> = {
  maalem: "Maâlem", benai: "Benaï", gebbas: "Gebbas", zellayji: "Zellayji",
  plombier: "Plombier", electricien: "Électricien", peintre: "Peintre",
  ferrailleur: "Ferrailleur", khaddam: "Khaddam", custom: "Custom",
};

export function AssistantBar() {
  const { t } = useI18n();
  const language = useAppStore((s) => s.language);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [executing, setExecuting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const suggestions = [
    t("ai.suggest1"),
    t("ai.suggest2"),
    t("ai.suggest3", { project: "Résidence" }),
    t("ai.suggest4"),
  ];

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const res = await apiRequest("/api/ai/assistant", "POST", { message: text, lang: language });
      setLoading(false);
      if (res.ok && res.data) {
        const data = res.data as { action: AssistantAction; raw: string };
        const action = data.action;
        // For read-only actions, execute immediately
        if (action.type === "query_profit" || action.type === "list_overdue_checks") {
          await executeReadonly(action);
        } else if (action.type === "info") {
          setMessages((prev) => [...prev, { role: "assistant", content: action.message || data.raw, action }]);
        } else {
          // Write action: show confirmation card
          const summary = describeAction(action, t);
          setMessages((prev) => [...prev, { role: "assistant", content: summary, action, pending: true }]);
        }
      } else {
        setMessages((prev) => [...prev, { role: "assistant", content: t("ai.unsupported") }]);
      }
    } catch {
      setLoading(false);
      setMessages((prev) => [...prev, { role: "assistant", content: t("ai.unsupported") }]);
    }
  };

  const executeReadonly = async (action: AssistantAction) => {
    setExecuting(true);
    try {
      if (action.type === "query_profit") {
        const url = action.projectId ? `/api/projects/${action.projectId}` : "/api/dashboard-summary";
        const res = await fetch(url);
        const j = await res.json();
        let result: string;
        if (action.projectId && j.summary) {
          result = `${t("ai.readOnly")}\n${t("proj.netProfit")}: ${formatCurrency(j.summary.netProfit, language)}\n${t("dash.profitMargin")}: ${j.summary.profitMargin}%`;
        } else {
          result = `${t("ai.readOnly")}\n${t("dash.netProfit")}: ${formatCurrency(j.stats.netProfit, language)}\n${t("dash.profitMargin")}: ${j.stats.profitMargin}%`;
        }
        setMessages((prev) => [...prev, { role: "assistant", content: result, action, result }]);
      } else if (action.type === "list_overdue_checks") {
        const res = await fetch("/api/checks");
        const j = await res.json();
        const overdue = (j.checks ?? []).filter((c: { status: string; dueDate: string }) => c.status === "pending" && new Date(c.dueDate) < new Date());
        if (overdue.length === 0) {
          result_set(setMessages, t("ai.readOnly") + "\n✓ " + t("dash.noChecksDue"), action);
        } else {
          const lines = overdue.map((c: { counterparty: string; amount: number; dueDate: string; direction: string }) =>
            `• ${c.counterparty} — ${formatCurrency(c.amount, language)} (${c.direction})`).join("\n");
          result_set(setMessages, `${t("ai.readOnly")}\n${overdue.length} ${t("check.overdue", { days: 0 })}:\n${lines}`, action);
        }
      }
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: t("ai.failed", { error: "fetch" }) }]);
    }
    setExecuting(false);
  };

  const confirmAction = async (msgIndex: number, action: AssistantAction) => {
    setExecuting(true);
    try {
      if (action.type === "add_worker") {
        // Pick first project if not specified
        const projectsRes = await fetch("/api/projects");
        const pj = await projectsRes.json();
        const projectId = action.projectId || pj.projects?.[0]?.id;
        if (!projectId) throw new Error("no project");
        const trade = action.trade || "khaddam";
        const name = action.name || `${TRADE_LABELS[trade] || trade} ${new Date().getDate()}`;
        const rate = action.dailyRate || (trade === "maalem" ? 450 : 250);
        const res = await apiRequest("/api/workers", "POST", {
          name, trade, projectId, dailyRate: rate, payType: "daily",
          tradeLabel: TRADE_LABELS[trade],
        });
        if (res.ok) {
          markDone(setMessages, msgIndex, t("ai.executed"));
        } else throw new Error(res.error || "failed");
      } else if (action.type === "mark_attendance") {
        // mark all active workers present today for the project
        const projectsRes = await fetch("/api/projects");
        const pj = await projectsRes.json();
        const projectId = action.projectId || pj.projects?.[0]?.id;
        if (!projectId) throw new Error("no project");
        const workersRes = await fetch("/api/workers");
        const wj = await workersRes.json();
        const workers = (wj.workers ?? []).filter((w: { projectId: string; status: string }) => w.projectId === projectId && w.status === "active");
        let count = 0;
        const today = new Date().toISOString();
        for (const w of workers) {
          const r = await apiRequest("/api/attendance", "POST", { workerId: w.id, projectId, date: today, status: action.status || "present" });
          if (r.ok) count++;
        }
        markDone(setMessages, msgIndex, `${count} ${t("ai.executed")}`);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "error";
      setMessages((prev) => prev.map((m, i) => i === msgIndex ? { ...m, content: t("ai.failed", { error: msg }), pending: false } : m));
    }
    setExecuting(false);
  };

  const cancelAction = (msgIndex: number) => {
    setMessages((prev) => prev.map((m, i) => i === msgIndex ? { ...m, pending: false, content: m.content + "\n\n[" + t("ai.cancel") + "]" } : m));
  };

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 end-6 z-40 flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-3 shadow-lg hover:shadow-xl transition-shadow"
        aria-label={t("ai.title")}
      >
        <Sparkles className="h-5 w-5" />
        <span className="text-sm font-medium hidden sm:inline">{t("ai.title")}</span>
      </button>

      {/* Assistant panel */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !loading && !executing && setOpen(false)} />
          <Card className="relative w-full sm:max-w-lg max-h-[85vh] sm:max-h-[80vh] flex flex-col rounded-t-2xl sm:rounded-2xl shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{t("ai.title")}</h3>
                  <p className="text-[10px] text-muted-foreground">BatiPro AI</p>
                </div>
              </div>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setOpen(false)} disabled={loading || executing}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 min-h-0">
              <div ref={scrollRef} className="p-4 space-y-3 max-h-[50vh]">
                {messages.length === 0 && (
                  <div className="text-center py-6">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary mb-3">
                      <Sparkles className="h-6 w-6" />
                    </div>
                    <p className="text-sm text-muted-foreground">{t("ai.welcome")}</p>
                    <div className="mt-4 flex flex-col gap-1.5 items-start">
                      {suggestions.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => send(s)}
                          className="w-full text-start text-xs rounded-md border px-3 py-2 hover:bg-muted transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                    <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${m.role === "user" ? "bg-muted text-foreground" : "bg-primary text-primary-foreground"}`}>
                      {m.role === "user" ? <UserIcon className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                    </div>
                    <div className={`max-w-[80%] ${m.role === "user" ? "items-end" : ""}`}>
                      <div className={`rounded-lg px-3 py-2 text-sm whitespace-pre-line ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                        {m.content}
                      </div>
                      {/* Confirmation card for write actions */}
                      {m.pending && m.action && (m.action.type === "add_worker" || m.action.type === "mark_attendance") && (
                        <div className="mt-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
                          <p className="text-xs font-medium text-primary mb-2 flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5" /> {t("ai.confirmTitle")}
                          </p>
                          <ActionPreview action={m.action} t={t} />
                          <div className="flex gap-2 mt-2">
                            <Button size="sm" className="h-7 gap-1" onClick={() => confirmAction(i, m.action!)} disabled={executing}>
                              {executing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                              {t("ai.execute")}
                            </Button>
                            <Button size="sm" variant="outline" className="h-7" onClick={() => cancelAction(i)} disabled={executing}>
                              {t("ai.cancel")}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                    <div className="rounded-lg bg-muted px-3 py-2 text-sm flex items-center gap-1.5">
                      <Loader2 className="h-3 w-3 animate-spin" /> {t("ai.thinking")}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Input */}
            <div className="p-3 border-t">
              <form
                onSubmit={(e) => { e.preventDefault(); send(input); }}
                className="flex gap-2"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t("ai.placeholder")}
                  disabled={loading || executing}
                  className="flex-1"
                />
                <Button type="submit" size="icon" disabled={loading || executing || !input.trim()}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl-flip" />}
                </Button>
              </form>
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

function ActionPreview({ action, t }: { action: AssistantAction; t: (k: string) => string }) {
  const icon = action.type === "add_worker" ? <HardHat className="h-4 w-4" /> : action.type === "mark_attendance" ? <Calendar className="h-4 w-4" /> : null;
  return (
    <div className="flex items-start gap-2">
      <span className="text-primary mt-0.5">{icon}</span>
      <div className="text-xs space-y-0.5">
        {action.type === "add_worker" && (
          <>
            <div><strong>{t("ai.suggest1")}</strong></div>
            <div className="text-muted-foreground">{t("crew.role")}: {action.trade ? TRADE_LABELS[action.trade] || action.trade : "—"}</div>
            {action.name && <div className="text-muted-foreground">{t("admin.col.user")}: {action.name}</div>}
            {action.dailyRate != null && <div className="text-muted-foreground">{t("crew.dailyRate")}: {formatCurrency(action.dailyRate, "fr")}</div>}
            {action.projectName && <div className="text-muted-foreground">{t("mat.project")}: {action.projectName}</div>}
          </>
        )}
        {action.type === "mark_attendance" && (
          <>
            <div><strong>{t("ai.suggest2")}</strong></div>
            <div className="text-muted-foreground">{t("crew.status")}: {action.status || "present"}</div>
            {action.projectName && <div className="text-muted-foreground">{t("mat.project")}: {action.projectName}</div>}
          </>
        )}
      </div>
    </div>
  );
}

function describeAction(action: AssistantAction, t: (k: string) => string): string {
  if (action.type === "add_worker") {
    return `${t("ai.confirmDesc")}: ${t("ai.suggest1")}${action.trade ? ` (${TRADE_LABELS[action.trade] || action.trade})` : ""}`;
  }
  if (action.type === "mark_attendance") {
    return `${t("ai.confirmDesc")}: ${t("ai.suggest2")}`;
  }
  return t("ai.confirmDesc");
}

// Helper to set a readonly result message
function result_set(setter: React.Dispatch<React.SetStateAction<Message[]>>, content: string, action: AssistantAction) {
  setter((prev) => [...prev, { role: "assistant", content, action, result: content }]);
}

function markDone(setter: React.Dispatch<React.SetStateAction<Message[]>>, msgIndex: number, result: string) {
  setter((prev) => prev.map((m, i) => i === msgIndex ? { ...m, pending: false, content: m.content + `\n\n✓ ${result}` } : m));
}
