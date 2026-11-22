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
import { useMounted } from "@/hooks/use-mounted";
import { usePermissions } from "@/hooks/use-permissions";
import { canAccessView } from "@/lib/permissions";

export default function Home() {
  const view = useAppStore((s) => s.view);
  const selectedProjectId = useAppStore((s) => s.selectedProjectId);
  const currentUser = useAppStore((s) => s.currentUser);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const setView = useAppStore((s) => s.setView);
  const perm = usePermissions();

  // Detect the dedicated Admin Portal via ?portal=admin query param.
  const mounted = useMounted();
  const isAdminPortal = mounted && typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("portal") === "admin"
    : false;

  // Auth guard: if not authenticated, force the login view.
  useEffect(() => {
    if (!currentUser) {
      setView("login");
    }
  }, [currentUser, setView]);

  // Run the session-sync hook only when authenticated (validates token online).
  useSessionSync();

  // === Routing decision tree ===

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

  // Guard: non-admins cannot reach the admin dashboard.
  if (view === "admin" && !isAdmin) {
    setView("dashboard");
  }

  // Permission guard: if the user's role doesn't permit this view, redirect to dashboard.
  if (!canAccessView(perm, view) && view !== "settings" && view !== "login") {
    setView("dashboard");
  }

  // Show nav for all main module views
  const showNav = ["dashboard", "analytics", "projects", "project-detail", "workforce", "checks", "materials", "subcontractors", "equipment", "tasks", "documents", "tools", "settings"].includes(view);
  // Show assistant bar on main operational views (not admin/settings/analytics)
  const showAssistant = ["dashboard", "projects", "project-detail", "workforce", "checks", "materials", "subcontractors", "equipment", "tasks", "documents"].includes(view);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {showNav && <MainNav />}
      <main className="flex-1 w-full mx-auto max-w-7xl px-3 sm:px-6 py-6 sm:py-8 pb-24 sm:pb-8">
        {view === "dashboard" && <DashboardView />}
        {view === "analytics" && <AnalyticsView />}
        {view === "projects" && <ProjectsView />}
        {view === "project-detail" && selectedProjectId && <ProjectDetailView projectId={selectedProjectId} />}
        {view === "workforce" && <WorkforceView />}
        {view === "checks" && <ChecksView />}
        {view === "materials" && <MaterialsView />}
        {view === "subcontractors" && <SubcontractorsView />}
        {view === "equipment" && <EquipmentView />}
        {view === "tasks" && <TasksView />}
        {view === "documents" && <DocumentsView />}
        {view === "tools" && <CalculatorView />}
        {view === "admin" && isAdmin && <AdminDashboard />}
        {view === "settings" && <SettingsView />}
      </main>
      <Footer />
      {showAssistant && <AssistantBar />}
      <GlobalSearch />
    </div>
  );
}
