import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Language } from "./i18n";

export type View =
  | "dashboard"
  | "projects"
  | "project-detail"
  | "workforce"
  | "checks"
  | "settings"
  | "admin-login"
  | "admin";

export type WorkforceTab = "workers" | "attendance" | "payroll";

interface AuthState {
  isAdmin: boolean;
  adminEmail: string | null;
}

interface AppState extends AuthState {
  view: View;
  selectedProjectId: string | null;
  workforceTab: WorkforceTab;
  language: Language;
  online: boolean;
  syncing: boolean;
  pendingSync: number;
  lastSync: number | null;
  // actions
  setView: (v: View) => void;
  openProject: (id: string) => void;
  closeProject: () => void;
  setWorkforceTab: (t: WorkforceTab) => void;
  setLanguage: (l: Language) => void;
  setOnline: (o: boolean) => void;
  setSyncing: (s: boolean) => void;
  setPendingSync: (n: number) => void;
  setLastSync: (t: number | null) => void;
  loginAdmin: (email: string) => void;
  logoutAdmin: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view: "dashboard",
      selectedProjectId: null,
      workforceTab: "workers",
      language: "fr",
      online: true,
      syncing: false,
      pendingSync: 0,
      lastSync: null,
      isAdmin: false,
      adminEmail: null,
      setView: (v) => set({ view: v }),
      openProject: (id) => set({ view: "project-detail", selectedProjectId: id }),
      closeProject: () => set({ view: "projects", selectedProjectId: null }),
      setWorkforceTab: (t) => set({ workforceTab: t }),
      setLanguage: (l) => set({ language: l }),
      setOnline: (o) => set({ online: o }),
      setSyncing: (s) => set({ syncing: s }),
      setPendingSync: (n) => set({ pendingSync: n }),
      setLastSync: (t) => set({ lastSync: t }),
      loginAdmin: (email) => set({ isAdmin: true, adminEmail: email, view: "admin" }),
      logoutAdmin: () => set({ isAdmin: false, adminEmail: null, view: "dashboard" }),
    }),
    {
      name: "batipro-store",
      partialize: (state) => ({
        language: state.language,
        isAdmin: state.isAdmin,
        adminEmail: state.adminEmail,
        view: state.view,
        workforceTab: state.workforceTab,
        lastSync: state.lastSync,
      }),
    }
  )
);
