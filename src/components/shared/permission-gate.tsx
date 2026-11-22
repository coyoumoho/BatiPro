"use client";

import { Lock } from "lucide-react";
import { usePermissions } from "@/hooks/use-permissions";
import { useI18n } from "@/hooks/use-i18n";
import { cn } from "@/lib/utils";

/**
 * Gate component that conditionally renders children based on the user's
 * financial permission. Roles without `canSeeFinancials` see a locked
 * placeholder instead of sensitive profit/revenue data.
 *
 * Usage:
 * <FinancialGate label="Net Profit">
 *   <NetProfitCard amount={netProfit} />
 * </FinancialGate>
 */
export function FinancialGate({
  children,
  label,
  className,
  compact = false,
}: {
  children: React.ReactNode;
  label?: string;
  className?: string;
  compact?: boolean;
}) {
  const perm = usePermissions();
  const { t } = useI18n();

  if (perm.canSeeFinancials) {
    return <>{children}</>;
  }

  // Supervisor: show locked placeholder
  if (compact) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs text-muted-foreground", className)}>
        <Lock className="h-3 w-3" />
        <span>—</span>
      </span>
    );
  }

  return (
    <div className={cn("flex items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 px-3 py-4 text-muted-foreground", className)}>
      <Lock className="h-4 w-4 shrink-0" />
      <span className="text-xs">
        {label ? `${label}: ` : ""}
        {t("role.restricted")}
      </span>
    </div>
  );
}

/**
 * Gate component that conditionally renders children based on a specific
 * permission flag. Used for action-level restrictions (e.g., hiding the
 * "Add Project" button from supervisors).
 *
 * Usage:
 * <PermissionGate require="canManageProjects">
 *   <Button>Add Project</Button>
 * </PermissionGate>
 */
export function PermissionGate({
  children,
  require,
  fallback = null,
}: {
  children: React.ReactNode;
  require: "canManageProjects" | "canManageWorkers" | "canSeeFinancials" | "canAccessAdmin";
  fallback?: React.ReactNode;
}) {
  const perm = usePermissions();

  if (perm[require]) {
    return <>{children}</>;
  }
  return <>{fallback}</>;
}
