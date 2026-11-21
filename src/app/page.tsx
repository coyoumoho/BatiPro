"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { AdminLoginView } from "@/components/admin/admin-login";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { SettingsView } from "@/components/settings/settings-view";

export default function Home() {
  const view = useAppStore((s) => s.view);
  const isAdmin = useAppStore((s) => s.isAdmin);
  const setView = useAppStore((s) => s.setView);

  // Guard: if not admin and trying to access admin dashboard, redirect to login
  useEffect(() => {
    if (view === "admin" && !isAdmin) {
      setView("admin-login");
    }
  }, [view, isAdmin, setView]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 w-full mx-auto max-w-7xl px-3 sm:px-6 py-6 sm:py-8">
        {view === "dashboard" && <DashboardView />}
        {view === "admin-login" && <AdminLoginView />}
        {view === "admin" && isAdmin && <AdminDashboard />}
        {view === "settings" && <SettingsView />}
      </main>
      <Footer />
    </div>
  );
}
