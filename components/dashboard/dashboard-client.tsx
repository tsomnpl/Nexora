"use client";

import React, { useState, useCallback } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  Users,
  CalendarDays,
  UserCheck,
  FileCheck2,
  FileBarChart2,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  ArrowUpRight,
  Info,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardMetrics, SmartAlert } from "@/lib/analytics/metrics";

interface DashboardClientProps {
  initialMetrics: DashboardMetrics;
  initialAlerts: SmartAlert[];
  communities: { id: string; name: string }[];
  isAdmin: boolean;
}

const CHART_COLORS = ["#082B59", "#00C6D7", "#164E8A", "#0EA5E9", "#38BDF8", "#64748B"];

export function DashboardClient({
  initialMetrics,
  initialAlerts,
  communities,
  isAdmin,
}: DashboardClientProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics>(initialMetrics);
  const [alerts, setAlerts] = useState<SmartAlert[]>(initialAlerts);
  const [periodDays, setPeriodDays] = useState<string>("365");
  const [selectedCommunity, setSelectedCommunity] = useState<string>("all");
  const [loading, setLoading] = useState(false);

  const fetchMetrics = useCallback(async (period: string, comm: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ periodDays: period });
      if (comm !== "all") qs.set("communityId", comm);
      const res = await fetch(`/api/dashboard?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMetrics(data.metrics);
        setAlerts(data.smartAlerts);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handlePeriodChange = (nextPeriod: string) => {
    setPeriodDays(nextPeriod);
    fetchMetrics(nextPeriod, selectedCommunity);
  };

  const handleCommunityChange = (nextComm: string) => {
    setSelectedCommunity(nextComm);
    fetchMetrics(periodDays, nextComm);
  };

  const k = metrics.kpis;

  return (
    <div className="space-y-6">
      {/* En-tête & Filtres */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
            {isAdmin ? "Tableau de bord institutionnel" : "Mon espace communautaire"}
          </h1>
          <p className="text-sm text-[#64748B]">
            Indicateurs calculés en temps réel depuis PostgreSQL — aucune donnée codée en dur.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={periodDays} onValueChange={handlePeriodChange}>
            <SelectTrigger className="w-[165px] bg-white">
              <SelectValue placeholder="Période" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="90">90 derniers jours</SelectItem>
              <SelectItem value="180">6 derniers mois</SelectItem>
              <SelectItem value="365">12 derniers mois</SelectItem>
              <SelectItem value="730">24 derniers mois</SelectItem>
            </SelectContent>
          </Select>

          {isAdmin && (
            <Select value={selectedCommunity} onValueChange={handleCommunityChange}>
              <SelectTrigger className="w-[210px] bg-white">
                <SelectValue placeholder="Toutes les communautés" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes les communautés</SelectItem>
                {communities.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            variant="outline"
            size="icon"
            onClick={() => fetchMetrics(periodDays, selectedCommunity)}
            disabled={loading}
            aria-label="Actualiser les statistiques"
            className="bg-white"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>

          {isAdmin && (
            <Link href="/assistant">
              <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
                <Sparkles className="mr-1.5 h-4 w-4 text-[#00C6D7]" />
                Assistant Rodium.AI
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* KPIs principaux */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="border-[#D8E0EA] border-t-2 border-t-[#082B59]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="swiss-label">
                Communautés
              </CardTitle>
              <Users className="h-4 w-4 text-[#00A3B4]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-[#082B59] tabular-nums">
                {k.totalCommunities}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                <span className="font-semibold text-emerald-700">{k.activeCommunities} actives</span>
                {" · "}
                <span>{k.inactiveCommunities} inactives</span>
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#D8E0EA] border-t-2 border-t-[#082B59]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="swiss-label">
                Événements
              </CardTitle>
              <CalendarDays className="h-4 w-4 text-[#00A3B4]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-[#082B59] tabular-nums">
                {k.totalEvents}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                <span className="font-semibold text-[#164E8A]">{k.completedEvents} réalisés</span>
                {" · "}
                <span>{k.upcomingEvents} à venir</span>
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#D8E0EA] border-t-2 border-t-[#00C6D7]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="swiss-label">
                Participations cumulées
              </CardTitle>
              <UserCheck className="h-4 w-4 text-[#00A3B4]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-[#082B59] tabular-nums">
                {k.cumulativeParticipants}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Uniques suivis :{" "}
                <span className="font-semibold text-[#082B59] tabular-nums">
                  {k.uniqueTrackedParticipants}
                </span>
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#D8E0EA] border-t-2 border-t-[#00C6D7]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="swiss-label">
                Inscriptions publiques
              </CardTitle>
              <UserCheck className="h-4 w-4 text-[#00A3B4]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-[#082B59] tabular-nums">
                {k.publicRegistrations}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Présences (ATTENDED) :{" "}
                <span className="font-semibold text-[#082B59] tabular-nums">
                  {k.attendedFromRegistrations}
                </span>
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#D8E0EA] border-t-2 border-t-[#082B59]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="swiss-label">
                Conventions
              </CardTitle>
              <FileCheck2 className="h-4 w-4 text-[#00A3B4]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-[#082B59] tabular-nums">
                {k.activeConventions}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                <span className="font-semibold text-amber-700">
                  {k.expiringConventions} à échéance
                </span>
                {" · "}
                <span className="text-red-700">{k.expiredConventions} exp.</span>
              </p>
            </CardContent>
          </Card>

          <Card className="border-[#D8E0EA] border-t-2 border-t-[#082B59]">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="swiss-label">
                Propositions en attente
              </CardTitle>
              <FileBarChart2 className="h-4 w-4 text-[#00A3B4]" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-extrabold text-[#082B59] tabular-nums">
                {k.pendingProposals}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Rapports :{" "}
                <span className="font-semibold text-[#082B59] tabular-nums">
                  {k.reportsCount}
                </span>
                {" · "}
                période : {k.proposedEvents} proposés
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Méthodologie de calcul — bandeau rectangulaire discret */}
      <div className="swiss-banner flex items-start gap-2.5 px-4 py-3 text-xs text-slate-700">
        <Info className="h-4 w-4 text-[#082B59] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div>
            <strong className="text-[#082B59]">Participations :</strong>{" "}
            {metrics.methodology.cumulativeParticipants}
          </div>
          <div>
            <strong className="text-[#082B59]">Inscriptions :</strong>{" "}
            {metrics.methodology.publicRegistrations}{" "}
            {metrics.methodology.attendedFromRegistrations}
          </div>
        </div>
      </div>

      {/* 6 Graphiques Recharts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 1. Évolution mensuelle des événements */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              1. Évolution mensuelle des événements
            </CardTitle>
            <CardDescription>Total programmé vs événements réalisés</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {metrics.charts.monthlyEvents.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.charts.monthlyEvents}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="events" name="Programmés" fill="#164E8A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Réalisés" fill="#00C6D7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 2. Évolution de la participation */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              2. Évolution mensuelle de la participation
            </CardTitle>
            <CardDescription>Participations cumulées sur événements réalisés</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {metrics.charts.monthlyParticipation.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metrics.charts.monthlyParticipation}>
                  <defs>
                    <linearGradient id="partGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00C6D7" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#00C6D7" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="participants"
                    name="Participants"
                    stroke="#082B59"
                    strokeWidth={2.5}
                    fill="url(#partGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 3. Répartition des événements par type */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              3. Répartition des événements par type
            </CardTitle>
            <CardDescription>Ateliers, conférences, bootcamps, hackathons, meetups</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {metrics.charts.eventsByType.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics.charts.eventsByType}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ name, value }) => `${name} (${value})`}
                  >
                    {metrics.charts.eventsByType.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 4. Répartition des communautés par domaine */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              4. Répartition des communautés par domaine
            </CardTitle>
            <CardDescription>Spécialités technologiques représentées</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {metrics.charts.communitiesByDomain.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.charts.communitiesByDomain}
                  layout="vertical"
                  margin={{ left: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                  <YAxis
                    type="category"
                    dataKey="domain"
                    width={150}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Communautés" fill="#082B59" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 5. Comparaison de l'activité des communautés */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              5. Comparaison de l&apos;activité des communautés
            </CardTitle>
            <CardDescription>Volume de participations par communauté</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {metrics.charts.communityComparison.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.charts.communityComparison}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-12} textAnchor="end" height={55} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="participants" name="Participants cumulés" fill="#00C6D7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* 6. État des conventions */}
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              6. Répartition des conventions suivies
            </CardTitle>
            <CardDescription>Statut contractuel dans le périmètre autorisé</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {metrics.charts.conventionsByStatus.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.charts.conventionsByStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Conventions" fill="#164E8A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Alertes intelligentes déterministes côté serveur */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Alertes de pilotage (calcul déterministe serveur)
            </CardTitle>
            <CardDescription>
              Échéances de conventions (90/60/30 j), communautés inactives, comptes rendus manquants et anomalies.
            </CardDescription>
          </div>
          <Badge variant="secondary" className="bg-[#082B59]/10 text-[#082B59]">
            {alerts.length} alerte(s)
          </Badge>
        </CardHeader>
        <CardContent>
          {alerts.length === 0 ? (
            <p className="text-sm text-slate-500 py-4">
              Aucune alerte critique détectée sur votre périmètre.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {alerts.slice(0, 8).map((alert) => (
                <div
                  key={alert.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Badge
                        className={
                          alert.severity === "CRITICAL"
                            ? "bg-red-100 text-red-700 hover:bg-red-100"
                            : alert.severity === "WARNING"
                              ? "bg-amber-100 text-amber-800 hover:bg-amber-100"
                              : "bg-sky-100 text-sky-800 hover:bg-sky-100"
                        }
                      >
                        {alert.severity === "CRITICAL"
                          ? "Critique"
                          : alert.severity === "WARNING"
                            ? "Attention"
                            : "Info"}
                      </Badge>
                      <span className="text-sm font-semibold text-slate-900">
                        {alert.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{alert.description}</p>
                  </div>
                  <Link href={alert.resourceUrl}>
                    <Button variant="ghost" size="sm" className="text-[#082B59]">
                      Consulter
                      <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/50 text-xs text-slate-500">
      Aucune donnée disponible sur la période sélectionnée.
    </div>
  );
}
