import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Language } from "./i18n";

export type View =
  | "login"
  | "dashboard"
  | "projects"
  | "project-detail"
  | "workforce"
  | "checks"
  | "materials"
  | "tools"
  | "documents"
  | "settings"
  | "admin";

export type WorkforceTab = "workers" | "attendance" | "payroll";
export type MaterialsTab = "purchases" | "price-intel";
export type ToolsTab = "calculator" | "guide";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "user";
  licenseTier?: string;
  company?: string | null;
  token: string;
}

interface AppState {
  // auth
  currentUser: CurrentUser | null;
  isAdmin: boolean;
  // routing
  view: View;
  selectedProjectId: string | null;
  workforceTab: WorkforceTab;
  materialsTab: MaterialsTab;
  toolsTab: ToolsTab;
  // prefs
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
  markGuideSeen: () => void;
  // auth actions
  signIn: (user: CurrentUser) => void;
  signOut: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      currentUser: null,
      isAdmin: false,
      view: "login",
      selectedProjectId: null,
      workforceTab: "workers",
      materialsTab: "purchases",
      toolsTab: "calculator",
      language: "fr",
      online: true,
      syncing: false,
      pendingSync: 0,
      lastSync: null,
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
      markGuideSeen: () => set({ guideSeen: true }),
      // Unified sign-in: admin lands on admin dashboard, users on the app dashboard.
      signIn: (user) =>
        set({
          currentUser: user,
          isAdmin: user.role === "admin",
          view: user.role === "admin" ? "admin" : "dashboard",
        }),
      // Sign-out cleanly terminates the session and returns to the unified login screen.
      signOut: () =>
        set({
          currentUser: null,
          isAdmin: false,
          view: "login",
          selectedProjectId: null,
        }),
    }),
    {
      name: "batipro-store",
      partialize: (state) => ({
        currentUser: state.currentUser,
        isAdmin: state.isAdmin,
        language: state.language,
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
