"use client";

import React, { useEffect, useState } from "react";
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
  LifeBuoy,
  Ticket,
} from "lucide-react";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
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
import { SupportHelpFab } from "@/components/support/support-help-fab";
import {
  ThemeToggle,
  LocaleSelect,
} from "@/components/ui/theme-locale-toggles";


interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface AppShellProps {
  user: AuthenticatedUser;
  /** Résultat serveur de isAdmin() (allowlist) — pas seulement user.role */
  effectiveIsAdmin: boolean;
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
  "/assistant": "Assistant institutionnel",
  "/aide": "Aide & problèmes",
  "/mes-tickets": "Mes tickets support",
  "/notifications": "Centre de notifications",
  "/users": "Utilisateurs & permissions",
  "/audit": "Journal d'activité",
  "/settings": "Paramètres & conformité",
  "/admin": "Administration",
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN_INSTITUT: "Admin Institut",
  RESPONSABLE_COMMUNAUTE: "Responsable Communauté",
  VISITEUR: "Visiteur",
};

export function AppShell({
  user,
  effectiveIsAdmin,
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
  const [unreadCount, setUnreadCount] = useState(initialUnread);

  useEffect(() => {
    setUnreadCount(initialUnread);
  }, [initialUnread]);

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        const res = await fetch("/api/notifications");
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (!cancelled && typeof data.unreadCount === "number") {
          setUnreadCount(data.unreadCount);
        }
      } catch {
        /* ignore */
      }
    }
    const id = window.setInterval(poll, 25_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, []);

  const isAdmin = effectiveIsAdmin;
  const isResponsable =
    !effectiveIsAdmin && user.role === "RESPONSABLE_COMMUNAUTE";

  const navItems: NavItem[] = isAdmin
    ? [
        { href: "/admin", label: "Admin", icon: ShieldCheck },
        { href: "/dashboard", label: "Vue d'ensemble", icon: LayoutDashboard },
        { href: "/admin/tickets", label: "Tickets support", icon: Ticket },
        { href: "/admin/communities", label: "Communautés", icon: Users },
        { href: "/events", label: "Événements", icon: CalendarDays },
        { href: "/admin/registrations", label: "Inscriptions", icon: UserCheck },
        { href: "/admin/venues", label: "Lieux & salles", icon: Globe },
        { href: "/conventions", label: "Conventions", icon: FileCheck2 },
        { href: "/participants", label: "Participants", icon: UserCheck },
        { href: "/impact", label: "Impact", icon: TrendingUp },
        { href: "/reports", label: "Rapports", icon: FileBarChart2 },
        { href: "/assistant", label: "Assistant", icon: Sparkles },
        { href: "/aide", label: "Aide", icon: LifeBuoy },
        {
          href: "/notifications",
          label: "Notifications",
          icon: Bell,
          badge: unreadCount,
        },
        { href: "/users", label: "Utilisateurs", icon: ShieldCheck },
        { href: "/audit", label: "Journal d'activité", icon: History },
        {
          href: "/admin/settings/security",
          label: "Sécurité & Passkeys",
          icon: ShieldCheck,
        },
        { href: "/settings", label: "Paramètres", icon: Settings },
      ]
    : isResponsable
      ? [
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
          { href: "/mes-tickets", label: "Mes tickets", icon: Ticket },
          { href: "/aide", label: "Aide", icon: LifeBuoy },
          {
            href: "/notifications",
            label: "Notifications",
            icon: Bell,
            badge: unreadCount,
          },
          { href: "/settings", label: "Paramètres", icon: Settings },
        ]
      : [
          { href: "/dashboard", label: "Mon accès", icon: LayoutDashboard },
          { href: "/mes-tickets", label: "Mes tickets", icon: Ticket },
          { href: "/aide", label: "Aide", icon: LifeBuoy },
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

  // Navigation latérale suisse : fond blanc pur, repère actif bleu profond + filet cyan
  const sidebarContent = (
    <div className="flex h-full flex-col bg-white text-slate-900 border-r border-[#D8E0EA] dark:bg-[#071526] dark:text-[#E8EEF6] dark:border-slate-700">
      <div className="flex h-16 items-center justify-between border-b border-[#D8E0EA] px-4 dark:border-slate-700">
        <Link href="/dashboard" className="flex items-center overflow-hidden">
          <NexoraLogo variant={collapsed ? "icon" : "dark"} size="sm" />
        </Link>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setCollapsed((c) => !c)}
          className="hidden lg:inline-flex text-[#64748B] hover:text-[#082B59] dark:text-slate-400 dark:hover:text-[#00C6D7]"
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
          <div className="mb-3 px-2.5 swiss-label">
            {isAdmin ? "Pilotage institutionnel" : "Espace communauté"}
          </div>
        )}
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" &&
                pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-[6px] px-2.5 py-2 text-sm transition-colors border-l-2",
                  active
                    ? "border-l-[#00C6D7] bg-[#082B59] text-white font-semibold"
                    : "border-l-transparent text-slate-700 font-medium hover:bg-[#F3F6FA] hover:text-[#082B59] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
                  collapsed && "justify-center px-2 border-l-0",
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active
                      ? "text-[#00C6D7]"
                      : "text-[#64748B] dark:text-slate-400",
                  )}
                />
                {!collapsed && (
                  <span className="flex-1 truncate">{item.label}</span>
                )}
                {!collapsed && item.badge && item.badge > 0 ? (
                  <span
                    className={cn(
                      "rounded-[4px] px-1.5 py-0.5 text-[11px] font-bold tabular-nums",
                      active
                        ? "bg-[#00C6D7] text-[#082B59]"
                        : "bg-[#F3F6FA] text-[#082B59] border border-[#D8E0EA]",
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#D8E0EA] p-3 space-y-2.5 bg-[#F3F6FA]/50 dark:border-slate-700 dark:bg-slate-900/40">
        <Link
          href="/"
          className={cn(
            "flex items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-xs font-medium text-[#082B59] hover:bg-white border border-transparent hover:border-[#D8E0EA] transition-colors dark:text-[#E8EEF6] dark:hover:bg-slate-800 dark:hover:border-slate-600",
            collapsed && "justify-center px-2",
          )}
        >
          <Globe className="h-4 w-4 shrink-0 text-[#00A3B4]" />
          {!collapsed && <span>Portail public NEXORA</span>}
        </Link>

        {!collapsed && isAdmin && (
          <div className="rounded-[6px] border border-[#D8E0EA] bg-white px-3 py-2 text-[11px] text-slate-600 space-y-1 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <div className="font-semibold text-[#082B59] dark:text-[#E8EEF6]">État technique</div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B] dark:text-slate-400">Connexion</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#082B59] dark:text-[#E8EEF6]">
                <span
                  className={`h-1.5 w-1.5 ${
                    clerkConfigured ? "bg-emerald-600" : "bg-amber-500"
                  }`}
                />
                {clerkConfigured ? "Active" : "Aperçu"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B] dark:text-slate-400">Assistance IA</span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#082B59] dark:text-[#E8EEF6]">
                <span
                  className={`h-1.5 w-1.5 ${
                    rodiumConfigured ? "bg-[#00C6D7]" : "bg-slate-400"
                  }`}
                />
                {rodiumConfigured ? "Disponible" : "Non configurée"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#64748B] dark:text-slate-400">Données</span>
              <span className="font-medium text-[#082B59] dark:text-[#E8EEF6]">
                {databaseMode === "postgres" ? "Sécurisées" : "Locale"}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F3F6FA] dark:bg-[#071526]">
      {/* Sidebar Desktop */}
      <aside
        className={cn(
          "hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block transition-all duration-200",
          collapsed ? "lg:w-[72px]" : "lg:w-64",
        )}
      >
        {sidebarContent}
      </aside>

      {/* Main content area */}
      <div
        className={cn(
          "flex flex-1 flex-col min-w-0 transition-all duration-200",
          collapsed ? "lg:pl-[72px]" : "lg:pl-64",
        )}
      >
        {/* Top Header — blanc pur, sans effet de flou */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#D8E0EA] bg-white px-4 lg:px-6 dark:border-slate-700 dark:bg-[#071526]">
          <div className="flex items-center gap-3 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="lg:hidden shrink-0"
                  aria-label="Ouvrir la navigation"
                >
                  <Menu className="h-5 w-5 text-[#082B59] dark:text-[#E8EEF6]" />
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
              <span className="hidden sm:inline font-bold tracking-tight text-[#082B59] dark:text-[#E8EEF6]">
                NEXORA
              </span>
              <ChevronRight className="hidden sm:inline h-4 w-4 text-slate-400 dark:text-slate-500" />
              <span className="font-semibold text-slate-900 truncate dark:text-[#E8EEF6]">
                {currentTitle}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <LocaleSelect />
              <ThemeToggle />
            </div>
            {/* Sélecteur de rôle de démonstration — visible UNIQUEMENT avant configuration Clerk */}
            {!clerkConfigured && isAdmin && (
              <div className="hidden md:flex items-center gap-2 rounded-[6px] border border-[#D8E0EA] bg-[#F3F6FA] px-2.5 py-1">
                <Lock className="h-3.5 w-3.5 text-[#082B59] shrink-0" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[#082B59] whitespace-nowrap">
                  Test RBAC
                </span>
                <Select
                  value={currentRoleValue}
                  onValueChange={handlePreviewRoleChange}
                  disabled={switchingRole}
                >
                  <SelectTrigger className="h-7 w-[205px] rounded-[5px] border-[#CBD5E1] bg-white text-xs">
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
                  <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#082B59]" />
                )}
              </div>
            )}

            <Link href="/notifications">
              <Button
                variant="ghost"
                size="icon"
                className="relative text-slate-600 hover:text-[#082B59] dark:text-slate-300 dark:hover:text-[#00C6D7]"
                aria-label="Notifications"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-[4px] bg-[#082B59] px-1 text-[10px] font-bold text-[#00C6D7] tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </Button>
            </Link>

            <div className="flex items-center gap-2.5 border-l border-[#D8E0EA] pl-3 dark:border-slate-700">
              <div className="hidden sm:flex flex-col items-end leading-tight">
                <span className="text-xs font-semibold text-[#082B59] max-w-[160px] truncate dark:text-[#E8EEF6]">
                  {user.fullName}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B] mt-0.5 dark:text-slate-400">
                  <span className="h-1.5 w-1.5 bg-[#00C6D7]" />
                  {ROLE_LABELS[user.role] ?? user.role}
                </span>
              </div>

              {clerkConfigured && user.authProvider === "clerk" ? (
                <UserButton />
              ) : (
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#082B59] text-xs font-bold text-white"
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

        {/* Bandeau discret — résumé humain, sans jargon technique */}
        {(!clerkConfigured || user.authProvider === "cursor-preview") && (
          <div className="border-b border-[#D8E0EA] bg-white px-4 py-2 text-xs text-slate-700 lg:px-6 flex flex-wrap items-center justify-between gap-2 dark:border-slate-700 dark:bg-[#071526] dark:text-slate-300">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 bg-[#00C6D7] shrink-0" />
              <span>
                <strong className="font-semibold text-[#082B59] dark:text-[#E8EEF6]">
                  Connecté :
                </strong>{" "}
                {isAdmin
                  ? "espace administrateur Institut."
                  : isResponsable
                    ? `espace responsable${user.communityName ? ` — ${user.communityName}` : ""}.`
                    : "compte visiteur — portail public et propositions d’activités."}
              </span>
            </div>
            {user.communityName && isResponsable ? (
              <span className="rounded-[4px] border border-[#D8E0EA] bg-[#F3F6FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#082B59] dark:border-slate-600 dark:bg-slate-800 dark:text-[#E8EEF6]">
                {user.communityName}
              </span>
            ) : null}
          </div>
        )}

        {/* Main View */}
        <main className="flex-1 p-5 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Bulle d’aide bas-droite — toujours visible une fois connecté */}
      <SupportHelpFab
        signedIn
        defaultName={user.fullName}
        defaultEmail={user.email}
      />
    </div>
  );
}
