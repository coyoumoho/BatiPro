"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { MainNav } from "@/components/shared/main-nav";
import { DashboardView } from "@/components/dashboard-v2/dashboard-view";
import { ProjectsView, ProjectDetailView } from "@/components/projects/projects-view";
import { WorkforceView } from "@/components/workforce/workforce-view";
import { ChecksView } from "@/components/checks/checks-view";
import { MaterialsView } from "@/components/materials/materials-view";
import { CalculatorView } from "@/components/tools/calculator-view";
import { DocumentsView } from "@/components/documents/documents-view";
import { AdminLoginView } from "@/components/admin/admin-login";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { SettingsView } from "@/components/settings/settings-view";
import { AssistantBar } from "@/components/assistant/assistant-bar";

export default function Home() {
  const view = useAppStore((s) => s.view);
  const selectedProjectId = useAppStore((s) => s.selectedProjectId);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const setView = useAppStore((s) => s.setView);

  // Guard: if not admin and trying to access admin dashboard, redirect to login
  useEffect(() => {
    if (view === "admin" && !isAdmin) {
      setView("admin-login");
    }
  }, [view, isAdmin, setView]);

  // Show nav for all main module views (not for admin-login/settings full-screen flows)
  const showNav = ["dashboard", "projects", "project-detail", "workforce", "checks", "materials", "documents", "tools"].includes(view);
  // Show assistant bar on main operational views (not on admin/settings)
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
        {view === "admin-login" && <AdminLoginView />}
        {view === "admin" && isAdmin && <AdminDashboard />}
        {view === "settings" && <SettingsView />}
      </main>
      <Footer />
      {showAssistant && <AssistantBar />}
    </div>
  );
}
