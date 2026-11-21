import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Language } from "./i18n";

export type View = "dashboard" | "admin-login" | "admin" | "settings";

export type Tab = "overview" | "projects" | "crew" | "materials" | "finances";

interface AuthState {
  isAdmin: boolean;
  adminEmail: string | null;
}

interface AppState extends AuthState {
  view: View;
  tab: Tab;
  language: Language;
  online: boolean;
  syncing: boolean;
  pendingSync: number;
  lastSync: number | null;
  // actions
  setView: (v: View) => void;
  setTab: (t: Tab) => void;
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
      tab: "overview",
      language: "en",
      online: true,
      syncing: false,
      pendingSync: 0,
      lastSync: null,
      isAdmin: false,
      adminEmail: null,
      setView: (v) => set({ view: v }),
      setTab: (t) => set({ tab: t }),
      setLanguage: (l) => set({ language: l }),
      setOnline: (o) => set({ online: o }),
      setSyncing: (s) => set({ syncing: s }),
      setPendingSync: (n) => set({ pendingSync: n }),
      setLastSync: (t) => set({ lastSync: t }),
      loginAdmin: (email) => set({ isAdmin: true, adminEmail: email, view: "admin" }),
      logoutAdmin: () => set({ isAdmin: false, adminEmail: null, view: "dashboard" }),
    }),
    {
      name: "builddesk-store",
      partialize: (state) => ({
        language: state.language,
        isAdmin: state.isAdmin,
        adminEmail: state.adminEmail,
        view: state.view,
        tab: state.tab,
        lastSync: state.lastSync,
      }),
    }
  )
);
