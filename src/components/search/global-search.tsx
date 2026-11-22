"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  Search, X, Building2, HardHat, FileCheck, Package, Wrench, FileText,
  Users, ChevronRight, Loader2, ListChecks,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { formatCurrency, formatDate } from "@/lib/format";

interface SearchResult {
  projects: Array<{ id: string; name: string; client: string; location: string; status: string }>;
  workers: Array<{ id: string; name: string; trade: string | null; phone: string | null; projectName: string }>;
  suppliers: Array<{ supplier: string; item: string }>;
  checks: Array<{ id: string; counterparty: string; amount: number; dueDate: string; status: string; direction: string }>;
  equipment: Array<{ id: string; name: string; type: string; ownership: string; status: string; projectName: string | null }>;
  documents: Array<{ id: string; number: string; type: string; createdAt: string }>;
  subcontractors: Array<{ id: string; name: string; specialty: string; status: string; projectName: string }>;
  tasks: Array<{ id: string; title: string; category: string; status: string; priority: string; assignee: string | null; projectName: string }>;
}

const CATEGORIES = [
  { key: "all", labelKey: "search.all", icon: Search },
  { key: "projects", labelKey: "search.projects", icon: Building2 },
  { key: "workers", labelKey: "search.workers", icon: HardHat },
  { key: "suppliers", labelKey: "search.suppliers", icon: Package },
  { key: "checks", labelKey: "search.checks", icon: FileCheck },
  { key: "equipment", labelKey: "search.equipment", icon: Wrench },
  { key: "documents", labelKey: "search.documents", icon: FileText },
  { key: "subcontractors", labelKey: "nav.subcontractors", icon: Users },
  { key: "tasks", labelKey: "nav.tasks", icon: ListChecks },
] as const;

export function GlobalSearch() {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const openProject = useAppStore((s) => s.openProject);
  const setView = useAppStore((s) => s.setView);
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string>("all");
  const [results, setResults] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset state when dialog closes by keying the inner content.
  // Focus input when opened (reads external state, doesn't setState in effect).
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 100);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open]);

  // Reset query/results when the dialog is closed.
  useEffect(() => {
    if (!open && (query || results || activeCat !== "all")) {
      const t = setTimeout(() => { setQuery(""); setResults(null); setActiveCat("all"); }, 200);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [open]);

  // Debounced search
  const doSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) { setResults(null); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      setResults(json.results ?? null);
    } catch { /* offline */ }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(query), 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, doSearch]);

  const handleResultClick = (cat: string, item: Record<string, unknown>) => {
    if (cat === "projects") { openProject(item.id as string); setOpen(false); }
    else if (cat === "workers") { setView("workforce"); setOpen(false); }
    else if (cat === "suppliers") { setView("materials"); setOpen(false); }
    else if (cat === "checks") { setView("checks"); setOpen(false); }
    else if (cat === "equipment") { setView("equipment"); setOpen(false); }
    else if (cat === "documents") { setView("documents"); setOpen(false); }
    else if (cat === "subcontractors") { setView("subcontractors"); setOpen(false); }
    else if (cat === "tasks") { setView("tasks"); setOpen(false); }
  };

  const totalCount = results
    ? Object.values(results).reduce((s, arr) => s + (Array.isArray(arr) ? arr.length : 0), 0)
    : 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4 pb-2 border-b">
          <DialogTitle className="flex items-center gap-2 text-base">
            <Search className="h-4 w-4 text-primary" /> {t("search.title")}
          </DialogTitle>
        </DialogHeader>

        {/* Search input */}
        <div className="p-3 border-b">
          <div className="relative">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("search.placeholder")}
              className="ps-9 pe-9 h-10"
            />
            {query && (
              <button onClick={() => setQuery("")} className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Category filters */}
          <div className="flex gap-1 mt-2 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => {
              const Icon = c.icon;
              const active = activeCat === c.key;
              const count = c.key === "all" ? totalCount : (results?.[c.key as keyof SearchResult] as unknown[] | undefined)?.length ?? 0;
              return (
                <button
                  key={c.key}
                  onClick={() => setActiveCat(c.key)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}
                >
                  <Icon className="h-3 w-3" />
                  {t(c.labelKey)}
                  {count > 0 && <span className="opacity-70">({count})</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Results */}
        <ScrollArea className="max-h-[55vh]">
          <div className="p-3">
            {query.trim().length < 2 ? (
              <p className="text-sm text-muted-foreground text-center py-8">{t("search.type")}</p>
            ) : loading ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
            ) : totalCount === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">{t("search.noResults")}</p>
            ) : (
              <div className="space-y-4">
                {results && activeCat === "all" && (
                  <>
                    <ResultSection title={t("search.projects")} items={results.projects.map((p) => ({ id: p.id, title: p.name, subtitle: `${p.client} · ${p.location}`, badge: p.status }))} cat="projects" onClick={handleResultClick} />
                    <ResultSection title={t("search.workers")} items={results.workers.map((w) => ({ id: w.id, title: w.name, subtitle: `${w.trade || "—"} · ${w.projectName}`, badge: null }))} cat="workers" onClick={handleResultClick} />
                    <ResultSection title={t("search.suppliers")} items={results.suppliers.map((s, i) => ({ id: String(i), title: s.supplier, subtitle: s.item, badge: null }))} cat="suppliers" onClick={handleResultClick} />
                    <ResultSection title={t("search.checks")} items={results.checks.map((c) => ({ id: c.id, title: c.counterparty, subtitle: formatDate(c.dueDate, language), badge: formatCurrency(c.amount, language) }))} cat="checks" onClick={handleResultClick} />
                    <ResultSection title={t("search.equipment")} items={results.equipment.map((e) => ({ id: e.id, title: e.name, subtitle: `${e.type} · ${e.projectName || "—"}`, badge: e.status }))} cat="equipment" onClick={handleResultClick} />
                    <ResultSection title={t("search.documents")} items={results.documents.map((d) => ({ id: d.id, title: d.number, subtitle: formatDate(d.createdAt, language), badge: d.type }))} cat="documents" onClick={handleResultClick} />
                    <ResultSection title={t("nav.subcontractors")} items={results.subcontractors.map((s) => ({ id: s.id, title: s.name, subtitle: `${s.specialty} · ${s.projectName}`, badge: s.status }))} cat="subcontractors" onClick={handleResultClick} />
                    <ResultSection title={t("nav.tasks")} items={results.tasks.map((tk) => ({ id: tk.id, title: tk.title, subtitle: `${tk.category} · ${tk.projectName}`, badge: tk.status }))} cat="tasks" onClick={handleResultClick} />
                  </>
                )}
                {results && activeCat !== "all" && activeCat !== "suppliers" && (
                  <ResultSection
                    title={t(CATEGORIES.find((c) => c.key === activeCat)?.labelKey || "")}
                    items={(results[activeCat as keyof SearchResult] as Array<Record<string, unknown>>).map((item) => {
                      if (activeCat === "projects") return { id: item.id as string, title: item.name as string, subtitle: `${item.client} · ${item.location}`, badge: item.status as string };
                      if (activeCat === "workers") return { id: item.id as string, title: item.name as string, subtitle: `${item.trade || "—"} · ${item.projectName}`, badge: null };
                      if (activeCat === "checks") return { id: item.id as string, title: item.counterparty as string, subtitle: formatDate(item.dueDate as string, language), badge: formatCurrency(item.amount as number, language) };
                      if (activeCat === "equipment") return { id: item.id as string, title: item.name as string, subtitle: `${item.type} · ${item.projectName || "—"}`, badge: item.status as string };
                      if (activeCat === "documents") return { id: item.id as string, title: item.number as string, subtitle: formatDate(item.createdAt as string, language), badge: item.type as string };
                      if (activeCat === "subcontractors") return { id: item.id as string, title: item.name as string, subtitle: `${item.specialty} · ${item.projectName}`, badge: item.status as string };
                      if (activeCat === "tasks") return { id: item.id as string, title: item.title as string, subtitle: `${item.category} · ${item.projectName}`, badge: item.status as string };
                      return { id: item.id as string, title: String(item), subtitle: "", badge: null };
                    })}
                    cat={activeCat}
                    onClick={handleResultClick}
                  />
                )}
                {results && activeCat === "suppliers" && (
                  <ResultSection
                    title={t("search.suppliers")}
                    items={results.suppliers.map((s, i) => ({ id: String(i), title: s.supplier, subtitle: s.item, badge: null }))}
                    cat="suppliers"
                    onClick={handleResultClick}
                  />
                )}
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function ResultSection({ title, items, cat, onClick }: {
  title: string;
  items: Array<{ id: string; title: string; subtitle: string; badge: string | null }>;
  cat: string;
  onClick: (cat: string, item: Record<string, unknown>) => void;
}) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5 px-1">{title} ({items.length})</h3>
      <div className="space-y-0.5">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onClick(cat, { id: item.id })}
            className="w-full flex items-center gap-3 rounded-md px-2 py-2 hover:bg-muted/60 text-start transition-colors"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{item.title}</p>
              <p className="text-xs text-muted-foreground truncate">{item.subtitle}</p>
            </div>
            {item.badge && (
              <Badge variant="outline" className="text-[10px] shrink-0">{item.badge}</Badge>
            )}
            <ChevronRight className="h-4 w-4 text-muted-foreground rtl-flip shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
