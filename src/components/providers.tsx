"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { LangDirSync } from "@/components/lang-dir-sync";
import { OfflineSyncMount } from "@/components/offline-sync-mount";
import { AutoSeeder } from "@/components/auto-seeder";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <LangDirSync />
      <OfflineSyncMount />
      <AutoSeeder />
      {children}
    </ThemeProvider>
  );
}
