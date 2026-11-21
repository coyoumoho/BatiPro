"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { MainNav } from "@/components/shared/main-nav";
import { UnifiedLogin } from "@/components/auth/unified-login";
import { DashboardView } from "@/components/dashboard-v2/dashboard-view";
import { ProjectsView, ProjectDetailView } from "@/components/projects/projects-view";
import { WorkforceView } from "@/components/workforce/workforce-view";
import { ChecksView } from "@/components/checks/checks-view";
import { MaterialsView } from "@/components/materials/materials-view";
import { CalculatorView } from "@/components/tools/calculator-view";
import { DocumentsView } from "@/components/documents/documents-view";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { SettingsView } from "@/components/settings/settings-view";
import { AssistantBar } from "@/components/assistant/assistant-bar";

export default function Home() {
  const view = useAppStore((s) => s.view);
  const selectedProjectId = useAppStore((s) => s.selectedProjectId);
  const currentUser = useAppStore((s) => s.currentUser);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const setView = useAppStore((s) => s.setView);

  // Auth guard: if not authenticated, force the unified login screen.
  useEffect(() => {
    if (!currentUser) {
      setView("login");
    }
  }, [currentUser, setView]);

  // If not authenticated, show only the unified login (no header/nav/footer).
  if (!currentUser) {
    return <UnifiedLogin />;
  }

  // Guard: non-admins cannot reach the admin dashboard.
  if (view === "admin" && !isAdmin) {
    setView("dashboard");
  }

  // Show nav for all main module views
  const showNav = ["dashboard", "projects", "project-detail", "workforce", "checks", "materials", "documents", "tools", "settings"].includes(view);
  // Show assistant bar on main operational views (not admin/settings)
  const showAssistant = ["dashboard", "projects", "project-detail", "workforce", "checks", "materials", "documents"].includes(view);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {showNav && <MainNav />}
      <main className="flex-1 w-full mx-auto max-w-7xl px-3 sm:px-6 py-6 sm:py-8 pb-24 sm:pb-8">
        {view === "dashboard" && <DashboardView />}
        {view === "projects" && <ProjectsView />}
        {view === "project-detail" && selectedProjectId && <ProjectDetailView projectId={selectedProjectId} />}
        {view === "workforce" && <WorkforceView />}
        {view === "checks" && <ChecksView />}
        {view === "materials" && <MaterialsView />}
        {view === "documents" && <DocumentsView />}
        {view === "tools" && <CalculatorView />}
        {view === "admin" && isAdmin && <AdminDashboard />}
        {view === "settings" && <SettingsView />}
      </main>
      <Footer />
      {showAssistant && <AssistantBar />}
    </div>
  );
}
