"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserButton } from "@clerk/nextjs";
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  FileCheck2,
  UserCheck,
  TrendingUp,
  FileBarChart2,
  Sparkles,
  Bell,
  ShieldCheck,
  History,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  Globe,
  RefreshCw,
  ChevronRight,
  Lock,
} from "lucide-react";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { AuthenticatedUser } from "@/lib/auth/session";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface AppShellProps {
  user: AuthenticatedUser;
  clerkConfigured: boolean;
  rodiumConfigured: boolean;
  databaseMode: "postgres" | "pglite-local";
  previewCommunities: { id: string; name: string }[];
  unreadNotifications: number;
  children: React.ReactNode;
}

const ROUTE_TITLES: Record<string, string> = {
  "/dashboard": "Vue d'ensemble",
  "/communities": "Registre des communautés",
  "/events": "Gestion des événements",
  "/conventions": "Registre des conventions",
  "/participants": "Participants & déclarations",
  "/impact": "Mesure d'impact",
  "/reports": "Rapports institutionnels",
  "/assistant": "Intelligence artificielle — Rodium.AI",
  "/notifications": "Centre de notifications",
  "/users": "Utilisateurs & permissions",
  "/audit": "Journal d'activité",
  "/settings": "Paramètres & conformité",
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN_INSTITUT: "Admin Institut",
  RESPONSABLE_COMMUNAUTE: "Responsable Communauté",
  VISITEUR: "Visiteur",
};

export function AppShell({
  user,
  clerkConfigured,
  rodiumConfigured,
  databaseMode,
  previewCommunities,
  unreadNotifications: initialUnread,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);
  const unreadCount = initialUnread;

  const isAdmin = user.role === "ADMIN_INSTITUT";

  const navItems: NavItem[] = isAdmin
    ? [
        { href: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
        { href: "/communities", label: "Communautés", icon: Users },
        { href: "/events", label: "Événements", icon: CalendarDays },
        { href: "/conventions", label: "Conventions", icon: FileCheck2 },
        { href: "/participants", label: "Participants", icon: UserCheck },
        { href: "/impact", label: "Impact", icon: TrendingUp },
        { href: "/reports", label: "Rapports", icon: FileBarChart2 },
        { href: "/assistant", label: "Intelligence IA", icon: Sparkles },
        {
          href: "/notifications",
          label: "Notifications",
          icon: Bell,
          badge: unreadCount,
        },
        { href: "/users", label: "Utilisateurs", icon: ShieldCheck },
        { href: "/audit", label: "Journal d'activité", icon: History },
        { href: "/settings", label: "Paramètres", icon: Settings },
      ]
    : [
        { href: "/dashboard", label: "Mon espace", icon: LayoutDashboard },
        { href: "/communities", label: "Ma communauté", icon: Users },
        { href: "/events", label: "Mes événements", icon: CalendarDays },
        { href: "/participants", label: "Mes participants", icon: UserCheck },
        { href: "/impact", label: "Mes statistiques", icon: TrendingUp },
        {
          href: "/conventions",
          label: "Documents autorisés",
          icon: FileCheck2,
        },
        {
          href: "/notifications",
          label: "Notifications",
          icon: Bell,
          badge: unreadCount,
        },
        { href: "/settings", label: "Paramètres", icon: Settings },
      ];

  const baseSegment = "/" + (pathname.split("/")[1] || "dashboard");
  const currentTitle = ROUTE_TITLES[baseSegment] ?? "NEXORA";

  async function handlePreviewRoleChange(value: string) {
    setSwitchingRole(true);
    try {
      const [role, communityId] = value.split("::");
      const res = await fetch("/api/auth/preview-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          communityId: communityId || null,
        }),
      });
      if (res.ok) {
        router.refresh();
        window.location.reload();
      }
    } finally {
      setSwitchingRole(false);
    }
  }

  const currentRoleValue =
    user.role === "RESPONSABLE_COMMUNAUTE" && user.communityId
      ? `RESPONSABLE_COMMUNAUTE::${user.communityId}`
      : user.role;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#082B59] text-white">
      <div className="flex h-16 items-center justify-between border-b border-[#164E8A] px-4">
        <Link href="/dashboard" className="flex items-center overflow-hidden">
          <NexoraLogo
            variant={collapsed ? "icon" : "light"}
            size="sm"
          />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex text-slate-300 hover:bg-[#164E8A] hover:text-white"
          aria-label="Réduire ou agrandir le menu"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {!collapsed && (
          <div className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {isAdmin ? "Pilotage institutionnel" : "Espace communauté"}
          </div>
        )}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#164E8A] text-white shadow-sm ring-1 ring-[#00C6D7]/40"
                    : "text-slate-200 hover:bg-[#103A73] hover:text-white",
                  collapsed && "justify-center px-2",
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-[#00C6D7]" : "text-slate-300",
                  )}
                />
                {!collapsed && (
                  <span className="flex-1 truncate">{item.label}</span>
                )}
                {!collapsed && item.badge && item.badge > 0 ? (
                  <span className="rounded-full bg-[#00C6D7] px-2 py-0.5 text-[11px] font-bold text-[#082B59]">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#164E8A] p-3 space-y-2">
        <Link
          href="/"
          className={cn(
            "flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-[#103A73] hover:text-white transition-colors",
            collapsed && "justify-center px-2",
          )}
        >
          <Globe className="h-4 w-4 shrink-0 text-[#00C6D7]" />
          {!collapsed && <span>Portail public NEXORA</span>}
        </Link>
        {!collapsed && (
          <div className="rounded-lg bg-[#051E40] px-3 py-2 text-[11px] text-slate-300 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Auth</span>
              <span className={clerkConfigured ? "text-[#00C6D7] font-medium" : "text-amber-300 font-medium"}>
                {clerkConfigured ? "Clerk actif" : "Aperçu sécurisé"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">IA Rodium</span>
              <span className={rodiumConfigured ? "text-[#00C6D7] font-medium" : "text-slate-400"}>
                {rodiumConfigured ? "Connecté" : "Clé requise"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Base</span>
              <span className="text-[#00C6D7] font-medium">
                {databaseMode === "postgres" ? "PostgreSQL" : "PGlite local"}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F3F6FA]">
      {/* Sidebar Desktop */}
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-all duration-200",
          collapsed ? "lg:w-[74px]" : "lg:w-64",
        )}
      >
        {sidebarContent}
      </aside>

      {/* Main content area */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 transition-all duration-200",
          collapsed ? "lg:pl-[74px]" : "lg:pl-64",
        )}
      >
        {/* Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="lg:hidden shrink-0"
                  aria-label="Ouvrir la navigation"
                >
                  <Menu className="h-5 w-5 text-[#082B59]" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0 border-0">
                {sidebarContent}
              </SheetContent>
            </Sheet>

            {/* Fil d'Ariane */}
            <nav
              aria-label="Fil d'Ariane"
              className="flex items-center gap-1.5 text-sm truncate"
            >
              <span className="hidden sm:inline font-semibold text-[#082B59]">
                NEXORA
              </span>
              <ChevronRight className="hidden sm:inline h-4 w-4 text-slate-400" />
              <span className="font-semibold text-slate-900 truncate">
                {currentTitle}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Sélecteur de rôle de démonstration — visible UNIQUEMENT avant configuration Clerk */}
            {!clerkConfigured && (
              <div className="hidden md:flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1">
                <Lock className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                <span className="text-[11px] font-medium text-amber-900 whitespace-nowrap">
                  Test RBAC :
                </span>
                <Select
                  value={currentRoleValue}
                  onValueChange={handlePreviewRoleChange}
                  disabled={switchingRole}
                >
                  <SelectTrigger className="h-7 w-[205px] border-amber-300 bg-white text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ADMIN_INSTITUT">
                      Admin Institut (Accès complet)
                    </SelectItem>
                    {previewCommunities.slice(0, 6).map((c) => (
                      <SelectItem
                        key={c.id}
                        value={`RESPONSABLE_COMMUNAUTE::${c.id}`}
                      >
                        Responsable — {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {switchingRole && (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-700" />
                )}
              </div>
            )}

            <Link href="/notifications">
              <Button
                variant="ghost"
                size="icon"
                className="relative text-slate-600 hover:text-[#082B59]"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#00C6D7] px-1 text-[10px] font-bold text-[#082B59]">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </Link>

            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
              <div className="hidden sm:flex flex-col items-end leading-tight">
                <span className="text-xs font-semibold text-slate-900 max-w-[160px] truncate">
                  {user.fullName}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <Badge
                    variant="secondary"
                    className="h-4 px-1.5 text-[10px] font-semibold bg-[#082B59]/10 text-[#082B59]"
                  >
                    {ROLE_LABELS[user.role] ?? user.role}
                  </Badge>
                </div>
              </div>

              {clerkConfigured ? (
                <UserButton />
              ) : (
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#082B59] text-xs font-bold text-[#00C6D7] ring-2 ring-[#00C6D7]/30"
                  title={`${user.fullName} (${user.email})`}
                >
                  {user.fullName
                    .split(" ")
                    .map((s) => s[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Bandeau contextuel discret si données de démonstration ou Clerk non encore configuré */}
        {!clerkConfigured && (
          <div className="border-b border-cyan-200/80 bg-[#082B59]/[0.04] px-4 py-2 text-xs text-slate-700 lg:px-6 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[#082B59]">Mode aperçu fonctionnel :</strong>{" "}
              les permissions RBAC serveur et PostgreSQL sont pleinement actifs. Ajoutez vos clés{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[11px] border">Clerk</code> et{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[11px] border">RODIUM_API_KEY</code>{" "}
              pour le déploiement final.
            </span>
            {user.communityName && (
              <Badge className="bg-[#00C6D7]/15 text-[#082B59] hover:bg-[#00C6D7]/20 border border-[#00C6D7]/40">
                Périmètre isolé : {user.communityName}
              </Badge>
            )}
          </div>
        )}

        {/* Main View */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
