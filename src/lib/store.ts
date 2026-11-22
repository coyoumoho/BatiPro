import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Language } from "./i18n";

export type View =
  | "login"
  | "dashboard"
  | "analytics"
  | "projects"
  | "project-detail"
  | "workforce"
  | "checks"
  | "materials"
  | "subcontractors"
  | "equipment"
  | "tasks"
  | "tools"
  | "documents"
  | "settings"
  | "admin";

export type WorkforceTab = "workers" | "attendance" | "payroll";
export type MaterialsTab = "purchases" | "price-intel";
export type ToolsTab = "calculator" | "guide";

/**
 * Cached user profile stored locally for offline-first operation.
 * The `status` field is the source of truth for offline access enforcement:
 * if an Admin suspends the user, the next online sync updates this cached
 * status to "suspended", and every subsequent app access checks it locally
 * — blocking the user even when the device is offline.
 */
export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "user";
  teamRole?: "owner" | "supervisor" | "accountant";
  status: "active" | "suspended";
  licenseTier?: string;
  company?: string | null;
  token: string;
  /** Epoch ms of the last server-side validation (online sync). */
  lastValidated: number | null;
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
  // global search
  globalSearchOpen: boolean;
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
  setGlobalSearchOpen: (v: boolean) => void;
  setLanguage: (l: Language) => void;
  setOnline: (o: boolean) => void;
  setSyncing: (s: boolean) => void;
  setPendingSync: (n: number) => void;
  setLastSync: (t: number | null) => void;
  markGuideSeen: () => void;
  // auth actions
  signIn: (user: CurrentUser) => void;
  signOut: () => void;
  /** Patch the cached user profile (used by the session-sync hook). */
  updateUserProfile: (patch: Partial<CurrentUser>) => void;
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
      globalSearchOpen: false,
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
      setGlobalSearchOpen: (v) => set({ globalSearchOpen: v }),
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
      // Patch cached profile — used when the session-sync hook refreshes status online.
      updateUserProfile: (patch) =>
        set((state) => {
          if (!state.currentUser) return {};
          const updated = { ...state.currentUser, ...patch };
          return {
            currentUser: updated,
            isAdmin: updated.role === "admin",
          };
        }),
    }),
    {
      name: "batipro-store",
      // Do NOT use skipHydration — it causes the loading freeze.
      // Zustand auto-hydrates synchronously from localStorage on first client render,
      // which is safe because the server render also produces the login shell
      // (currentUser=null). If localStorage has a cached session, the client
      // re-renders immediately after hydration with the persisted state.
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
      // onRehydrateStorage is called AFTER the store rehydrates from localStorage.
      // We use it to validate the persisted view — if the user is authenticated
      // but the view is "login" (stale), redirect to the dashboard.
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // If the user is authenticated but the view is "login", fix it.
        if (state.currentUser && state.view === "login") {
          state.view = state.currentUser.role === "admin" ? "admin" : "dashboard";
        }
        // If no user but view is not "login", reset to login.
        if (!state.currentUser && state.view !== "login") {
          state.view = "login";
        }
      },
    }
  )
);
