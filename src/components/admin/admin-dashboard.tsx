"use client";

import { useState } from "react";
import {
  MoreHorizontal, Ban, CheckCircle2, CalendarPlus, BadgeCheck,
  Trash2, ShieldCheck, ArrowLeft, Search, Users, UserCheck,
  UserX, Clock, Loader2, UserCog,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuLabel,
  DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppStore } from "@/lib/store";
import { useI18n } from "@/hooks/use-i18n";
import { useFetch, apiRequest } from "@/hooks/use-fetch";
import { formatDate, daysUntil } from "@/lib/format";
import { toast } from "sonner";
import { StatCard, EmptyState } from "../dashboard/stat-card";
import {
  ExtendTrialDialog, UpdateLicenseDialog, DeleteUserDialog, type User,
} from "./user-dialogs";
import { SecurityPanel } from "./security-panel";

interface UsersResponse {
  ok: boolean;
  users: User[];
}

export function AdminDashboard() {
  const setView = useAppStore((s) => s.setView);
  const language = useAppStore((s) => s.language);
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [licenseFilter, setLicenseFilter] = useState<string>("all");

  // action dialog state
  const [trialUser, setTrialUser] = useState<User | null>(null);
  const [licenseUser, setLicenseUser] = useState<User | null>(null);
  const [deleteUser, setDeleteUser] = useState<User | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = new URLSearchParams();
  if (search) query.set("search", search);
  if (roleFilter !== "all") query.set("role", roleFilter);
  if (statusFilter !== "all") query.set("status", statusFilter);
  if (licenseFilter !== "all") query.set("license", licenseFilter);
  const { data, loading, refetch } = useFetch<UsersResponse>(`/api/users?${query.toString()}`);

  const users = data?.users ?? [];
  const total = users.length;
  const active = users.filter((u) => u.status === "active").length;
  const suspended = users.filter((u) => u.status === "suspended").length;
  const onTrial = users.filter((u) => u.licenseTier === "trial").length;

  const toggleSuspend = async (u: User) => {
    setBusyId(u.id);
    const suspend = u.status === "active";
    const res = await apiRequest(`/api/users/${u.id}/suspend`, "POST", { suspend }, {
      onError: () => toast.error(t("toast.error")),
    });
    setBusyId(null);
    if (res.ok) {
      toast.success(suspend ? t("toast.suspended") : t("toast.activated"));
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5">
            <ShieldCheck className="h-7 w-7 text-primary" />
            {t("admin.title")}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{t("admin.subtitle")}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setView("dashboard")} className="gap-1.5 self-start sm:self-auto">
          <ArrowLeft className="h-4 w-4 rtl-flip" /> {t("admin.backToApp")}
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t("admin.totalUsers")} value={loading ? "" : String(total)} icon={<Users className="h-5 w-5" />} accent="primary" loading={loading} />
        <StatCard label={t("admin.activeUsers")} value={loading ? "" : String(active)} icon={<UserCheck className="h-5 w-5" />} accent="success" loading={loading} />
        <StatCard label={t("admin.suspendedUsers")} value={loading ? "" : String(suspended)} icon={<UserX className="h-5 w-5" />} accent="destructive" loading={loading} />
        <StatCard label={t("admin.trialUsers")} value={loading ? "" : String(onTrial)} icon={<Clock className="h-5 w-5" />} accent="warning" loading={loading} />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("admin.search")}
                className="ps-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-full md:w-36"><SelectValue placeholder={t("admin.col.role")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.col.role")}</SelectItem>
                <SelectItem value="admin">{t("admin.role.admin")}</SelectItem>
                <SelectItem value="user">{t("admin.role.user")}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full md:w-36"><SelectValue placeholder={t("admin.col.status")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.col.status")}</SelectItem>
                <SelectItem value="active">{t("admin.status.active")}</SelectItem>
                <SelectItem value="suspended">{t("admin.status.suspended")}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={licenseFilter} onValueChange={setLicenseFilter}>
              <SelectTrigger className="w-full md:w-36"><SelectValue placeholder={t("admin.col.license")} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("admin.col.license")}</SelectItem>
                <SelectItem value="trial">{t("admin.license.trial")}</SelectItem>
                <SelectItem value="monthly">{t("admin.license.monthly")}</SelectItem>
                <SelectItem value="annual">{t("admin.license.annual")}</SelectItem>
                <SelectItem value="lifetime">{t("admin.license.lifetime")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-2">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : users.length === 0 ? (
            <EmptyState message={t("misc.noResults")} />
          ) : (
            <ScrollArea className="max-h-[65vh]">
              <Table>
                <TableHeader>
                  <TableRow className="sticky top-0 bg-muted/90 backdrop-blur z-10 hover:bg-muted/90">
                    <TableHead className="min-w-[200px]">{t("admin.col.user")}</TableHead>
                    <TableHead className="min-w-[110px]">{t("admin.col.role")}</TableHead>
                    <TableHead className="min-w-[110px]">{t("admin.col.license")}</TableHead>
                    <TableHead className="min-w-[110px]">{t("admin.col.status")}</TableHead>
                    <TableHead className="min-w-[130px]">{t("admin.col.expires")}</TableHead>
                    <TableHead className="text-end w-[60px]">{t("admin.col.actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => {
                    const exp = u.expiresAt || u.trialEndsAt;
                    const left = daysUntil(exp);
                    const expired = exp && left < 0;
                    const isSuspended = u.status === "suspended";
                    return (
                      <TableRow key={u.id} className={isSuspended ? "opacity-60" : ""}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-9 w-9">
                              <AvatarFallback className={u.role === "admin" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}>
                                {u.name.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="font-medium truncate flex items-center gap-1.5">
                                {u.name}
                                {u.role === "admin" && <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />}
                              </div>
                              <div className="text-xs text-muted-foreground truncate">{u.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <Badge variant="outline" className={u.role === "admin" ? "border-primary/30 text-primary" : ""}>
                              {u.role === "admin" ? t("admin.role.admin") : t("admin.role.user")}
                            </Badge>
                            {u.role !== "admin" && u.teamRole && (
                              <Badge variant="outline" className="text-[10px] w-fit">
                                {t(`role.${u.teamRole}`)}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <LicenseBadge tier={u.licenseTier} t={t} />
                        </TableCell>
                        <TableCell>
                          {isSuspended ? (
                            <Badge variant="outline" className="border-destructive/30 bg-destructive/10 text-destructive">
                              <Ban className="h-3 w-3 me-1" /> {t("admin.status.suspended")}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
                              <CheckCircle2 className="h-3 w-3 me-1" /> {t("admin.status.active")}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {exp ? (
                            <div className="text-sm">
                              <div className="font-medium">{formatDate(exp, language)}</div>
                              <div className={`text-xs ${expired ? "text-destructive" : left <= 7 ? "text-warning" : "text-muted-foreground"}`}>
                                {expired ? t("misc.expired") : `${left} ${t("misc.days")}`}
                              </div>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">{t("misc.never")}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8" disabled={busyId === u.id}>
                                {busyId === u.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MoreHorizontal className="h-4 w-4" />}
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="min-w-[200px]">
                              <DropdownMenuLabel className="text-xs text-muted-foreground">{t("action.menu")}</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              {isSuspended ? (
                                <DropdownMenuItem onClick={() => toggleSuspend(u)} className="gap-2 cursor-pointer">
                                  <CheckCircle2 className="h-4 w-4 text-success" /> {t("action.activate")}
                                </DropdownMenuItem>
                              ) : (
                                <DropdownMenuItem onClick={() => toggleSuspend(u)} className="gap-2 cursor-pointer" disabled={u.role === "admin"}>
                                  <Ban className="h-4 w-4 text-destructive" /> {t("action.suspend")}
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => setTrialUser(u)} className="gap-2 cursor-pointer">
                                <CalendarPlus className="h-4 w-4 text-primary" /> {t("action.extendTrial")}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => setLicenseUser(u)} className="gap-2 cursor-pointer">
                                <BadgeCheck className="h-4 w-4 text-primary" /> {t("action.updateLicense")}
                              </DropdownMenuItem>
                              {u.role !== "admin" && (
                                <DropdownMenuSub>
                                  <DropdownMenuSubTrigger className="gap-2 cursor-pointer">
                                    <UserCog className="h-4 w-4 text-primary" /> {t("role.teamRole")}
                                  </DropdownMenuSubTrigger>
                                  <DropdownMenuSubContent>
                                    {(["owner", "supervisor", "accountant"] as const).map((tr) => (
                                      <DropdownMenuItem
                                        key={tr}
                                        onClick={async () => {
                                          setBusyId(u.id);
                                          await apiRequest(`/api/users/${u.id}`, "PATCH", { teamRole: tr });
                                          setBusyId(null);
                                          toast.success(t("role.updateTitle"));
                                          refetch();
                                        }}
                                        className="gap-2 cursor-pointer"
                                      >
                                        {tr === (u.teamRole || "owner") && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                                        <span className="flex flex-col">
                                          <span className="text-sm font-medium">{t(`role.${tr}`)}</span>
                                          <span className="text-xs text-muted-foreground">{t(`role.${tr}Desc`)}</span>
                                        </span>
                                      </DropdownMenuItem>
                                    ))}
                                  </DropdownMenuSubContent>
                                </DropdownMenuSub>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteUser(u)}
                                className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                                disabled={u.role === "admin"}
                              >
                                <Trash2 className="h-4 w-4" /> {t("action.delete")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Security & Credentials panel */}
      <SecurityPanel />

      {/* Dialogs */}
      <ExtendTrialDialog user={trialUser} open={!!trialUser} onOpenChange={(v) => !v && setTrialUser(null)} onDone={refetch} />
      <UpdateLicenseDialog key={licenseUser?.id || "none"} user={licenseUser} open={!!licenseUser} onOpenChange={(v) => !v && setLicenseUser(null)} onDone={refetch} />
      <DeleteUserDialog user={deleteUser} open={!!deleteUser} onOpenChange={(v) => !v && setDeleteUser(null)} onDone={refetch} />
    </div>
  );
}

function LicenseBadge({ tier, t }: { tier: string; t: (k: string) => string }) {
  const map: Record<string, string> = {
    trial: "border-warning/30 bg-warning/10 text-warning",
    monthly: "border-primary/30 bg-primary/10 text-primary",
    annual: "border-success/30 bg-success/10 text-success",
    lifetime: "border-chart-2/40 bg-accent text-accent-foreground",
  };
  return (
    <Badge variant="outline" className={map[tier] || ""}>
      {t(`admin.license.${tier}`)}
    </Badge>
  );
}
