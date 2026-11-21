"use client";

import { useOfflineSync } from "@/lib/sync";

/**
 * Mounts the offline sync engine at the app root.
 */
export function OfflineSyncMount() {
  useOfflineSync();
  return null;
}
