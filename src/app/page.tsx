"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { MainNav } from "@/components/shared/main-nav";
import { UnifiedLogin, SuspendedScreen } from "@/components/auth/unified-login";
import { AdminPortal } from "@/components/auth/admin-portal";
import { DashboardView } from "@/components/dashboard-v2/dashboard-view";
import { AnalyticsView } from "@/components/analytics/analytics-view";
import { GlobalSearch } from "@/components/search/global-search";
import { ProjectsView, ProjectDetailView } from "@/components/projects/projects-view";
import { WorkforceView } from "@/components/workforce/workforce-view";
import { ChecksView } from "@/components/checks/checks-view";
import { MaterialsView } from "@/components/materials/materials-view";
import { SubcontractorsView } from "@/components/subcontractors/subcontractors-view";
import { EquipmentView } from "@/components/equipment/equipment-view";
import { TasksView } from "@/components/tasks/tasks-view";
import { CalculatorView } from "@/components/tools/calculator-view";
import { DocumentsView } from "@/components/documents/documents-view";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { SettingsView } from "@/components/settings/settings-view";
import { AssistantBar } from "@/components/assistant/assistant-bar";
import { useSessionSync } from "@/hooks/use-session-sync";
import { useHydrated } from "@/hooks/use-hydrated";
import { usePermissions } from "@/hooks/use-permissions";
import { canAccessView } from "@/lib/permissions";

/**
 * Valid authenticated views. "login" is excluded — it's the unauthenticated state.
 * If a persisted/stale view falls outside this set, the guard redirects to "dashboard".
 */
const VALID_VIEWS = new Set([
  "dashboard", "analytics", "projects", "project-detail", "workforce", "checks",
  "materials", "subcontractors", "equipment", "tasks", "documents", "tools",
  "settings", "admin",
]);

export default function Home() {
  const view = useAppStore((s) => s.view);
  const selectedProjectId = useAppStore((s) => s.selectedProjectId);
  const currentUser = useAppStore((s) => s.currentUser);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const setView = useAppStore((s) => s.setView);
  const perm = usePermissions();

  // === Hydration guard ===
  // The Zustand store uses skipHydration: true, so on first client render
  // the store has its default values (currentUser=null, view="login").
  // useHydrated() returns false until the persisted state is rehydrated,
  // then returns true. This prevents the blank-viewport race where a stale
  // "view" (e.g. "analytics") renders before currentUser hydrates.
  const hydrated = useHydrated();

  // Detect the dedicated Admin Portal via ?portal=admin query param.
  const isAdminPortal = hydrated && typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("portal") === "admin"
    : false;

  // === Auth & view guard (in an effect, not during render) ===
  // Moves all setView() calls into an effect to avoid render-phase state updates
  // which can cause React to silently skip the update or throw.
  useEffect(() => {
    if (!hydrated) return;

    // If not authenticated, force the login view.
    if (!currentUser) {
      if (view !== "login") setView("login");
      return;
    }

    // If the cached status is suspended, the SuspendedScreen renders — no view change needed.
    if (currentUser.status === "suspended") return;

    // Guard: non-admins cannot reach the admin dashboard.
    if (view === "admin" && !isAdmin) {
      setView("dashboard");
      return;
    }

    // Permission guard: if the user's role doesn't permit this view, redirect to dashboard.
    if (view !== "settings" && view !== "login" && !canAccessView(perm, view)) {
      setView("dashboard");
      return;
    }

    // Stale/invalid view guard: if the view is "login" but the user IS authenticated,
    // or the view is not in the valid set, default to dashboard.
    if (view === "login" || !VALID_VIEWS.has(view)) {
      setView(isAdmin ? "admin" : "dashboard");
    }
  }, [hydrated, currentUser, view, isAdmin, perm, setView]);

  // Run the session-sync hook only when authenticated (validates token online).
  useSessionSync();

  // === Routing decision tree ===
  // Before hydration: render the login shell to match SSR output (prevents mismatch).
  if (!hydrated) {
    return <UnifiedLogin />;
  }

  // 1. Dedicated Admin Portal route (?portal=admin) — only when NOT authenticated.
  if (isAdminPortal && !currentUser) {
    return <AdminPortal />;
  }

  // 2. Not authenticated → show the user-only unified login (no admin exposure).
  if (!currentUser) {
    return <UnifiedLogin />;
  }

  // 3. If the cached status is suspended, show the blocked screen.
  if (currentUser.status === "suspended") {
    return <SuspendedScreen />;
  }

  // 4. Fallback: if the view is invalid or "login" (shouldn't happen after the guard
  //    effect, but as a safety net), show the dashboard for authenticated users.
  const effectiveView = (view === "login" || !VALID_VIEWS.has(view))
    ? (isAdmin ? "admin" : "dashboard")
    : view;

  // Show nav for all main module views
  const showNav = VALID_VIEWS.has(effectiveView) && effectiveView !== "admin";
  // Show assistant bar on main operational views (not admin/settings/analytics)
  const showAssistant = ["dashboard", "projects", "project-detail", "workforce", "checks", "materials", "subcontractors", "equipment", "tasks", "documents"].includes(effectiveView);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {showNav && <MainNav />}
      <main className="flex-1 w-full mx-auto max-w-7xl px-3 sm:px-6 py-6 sm:py-8 pb-24 sm:pb-8">
        {effectiveView === "dashboard" && <DashboardView />}
        {effectiveView === "analytics" && <AnalyticsView />}
        {effectiveView === "projects" && <ProjectsView />}
        {effectiveView === "project-detail" && selectedProjectId && <ProjectDetailView projectId={selectedProjectId} />}
        {effectiveView === "workforce" && <WorkforceView />}
        {effectiveView === "checks" && <ChecksView />}
        {effectiveView === "materials" && <MaterialsView />}
        {effectiveView === "subcontractors" && <SubcontractorsView />}
        {effectiveView === "equipment" && <EquipmentView />}
        {effectiveView === "tasks" && <TasksView />}
        {effectiveView === "documents" && <DocumentsView />}
        {effectiveView === "tools" && <CalculatorView />}
        {effectiveView === "admin" && isAdmin && <AdminDashboard />}
        {effectiveView === "settings" && <SettingsView />}
        {/* Safety net: if no view matched, show dashboard */}
        {!VALID_VIEWS.has(effectiveView) && <DashboardView />}
      </main>
      <Footer />
      {showAssistant && <AssistantBar />}
      <GlobalSearch />
    </div>
  );
}
