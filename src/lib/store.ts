import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Language } from "./i18n";

export type View =
  | "dashboard"
  | "projects"
  | "project-detail"
  | "workforce"
  | "checks"
  | "materials"
  | "tools"
  | "documents"
  | "settings"
  | "admin-login"
  | "admin";

export type WorkforceTab = "workers" | "attendance" | "payroll";
export type MaterialsTab = "purchases" | "price-intel";
export type ToolsTab = "calculator" | "guide";

interface AuthState {
  isAdmin: boolean;
  adminEmail: string | null;
}

interface AppState extends AuthState {
  view: View;
  selectedProjectId: string | null;
  workforceTab: WorkforceTab;
  materialsTab: MaterialsTab;
  toolsTab: ToolsTab;
  language: Language;
  online: boolean;
  syncing: boolean;
  pendingSync: number;
  lastSync: number | null;
  guideSeen: boolean;
  // actions
  setView: (v: View) => void;
  openProject: (id: string) => void;
  closeProject: () => void;
  setWorkforceTab: (t: WorkforceTab) => void;
  setMaterialsTab: (t: MaterialsTab) => void;
  setToolsTab: (t: ToolsTab) => void;
  setLanguage: (l: Language) => void;
  setOnline: (o: boolean) => void;
  setSyncing: (s: boolean) => void;
  setPendingSync: (n: number) => void;
  setLastSync: (t: number | null) => void;
  loginAdmin: (email: string) => void;
  logoutAdmin: () => void;
  markGuideSeen: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view: "dashboard",
      selectedProjectId: null,
      workforceTab: "workers",
      materialsTab: "purchases",
      toolsTab: "calculator",
      language: "fr",
      online: true,
      syncing: false,
      pendingSync: 0,
      lastSync: null,
      isAdmin: false,
      adminEmail: null,
      guideSeen: false,
      setView: (v) => set({ view: v }),
      openProject: (id) => set({ view: "project-detail", selectedProjectId: id }),
      closeProject: () => set({ view: "projects", selectedProjectId: null }),
      setWorkforceTab: (t) => set({ workforceTab: t }),
      setMaterialsTab: (t) => set({ materialsTab: t }),
      setToolsTab: (t) => set({ toolsTab: t }),
      setLanguage: (l) => set({ language: l }),
      setOnline: (o) => set({ online: o }),
      setSyncing: (s) => set({ syncing: s }),
      setPendingSync: (n) => set({ pendingSync: n }),
      setLastSync: (t) => set({ lastSync: t }),
      loginAdmin: (email) => set({ isAdmin: true, adminEmail: email, view: "admin" }),
      logoutAdmin: () => set({ isAdmin: false, adminEmail: null, view: "dashboard" }),
      markGuideSeen: () => set({ guideSeen: true }),
    }),
    {
      name: "batipro-store",
      partialize: (state) => ({
        language: state.language,
        isAdmin: state.isAdmin,
        adminEmail: state.adminEmail,
        view: state.view,
        workforceTab: state.workforceTab,
        materialsTab: state.materialsTab,
        toolsTab: state.toolsTab,
        lastSync: state.lastSync,
        guideSeen: state.guideSeen,
      }),
    }
  )
);
