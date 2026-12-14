"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { UserCheck, ShieldCheck, Plus, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ParticipantsPayload {
  summary: {
    eventsCompleted: number;
    cumulativeParticipations: number;
    uniqueTrackedReferences: number;
    declaredUniqueEstimate: number;
    recordedAnonymizedEntries: number;
    methodology: {
      cumulative: string;
      unique: string;
      privacyNotice: string;
    };
  };
  ageDistribution: { ageRange: string; count: number }[];
  events: {
    id: string;
    title: string;
    communityName: string;
    eventType: string;
    startDate: string;
    status: string;
    participantCount: number;
    uniqueParticipantCount: number | null;
    recordedEntries: number;
  }[];
}

export function ParticipantsClient() {
  const [data, setData] = useState<ParticipantsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [countToAdd, setCountToAdd] = useState("5");
  const [ageRange, setAgeRange] = useState("18-24");
  const [refPrefix, setRefPrefix] = useState("ANON-2026");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/participants?periodDays=365");
      if (res.ok) {
        const payload = (await res.json()) as ParticipantsPayload;
        setData(payload);
        if (!selectedEventId && payload.events[0]) {
          setSelectedEventId(payload.events[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [selectedEventId]);

  useEffect(() => {
    let active = true;
    fetch("/api/participants?periodDays=365")
      .then((res) => (res.ok ? (res.json() as Promise<ParticipantsPayload>) : null))
      .then((payload) => {
        if (!active || !payload) return;
        setData(payload);
        if (payload.events[0]) {
          setSelectedEventId((prev) => prev || payload.events[0].id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleDeclareBatch(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEventId) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const count = Math.min(Math.max(Number(countToAdd) || 1, 1), 100);
      const stamp = Date.now().toString(36).slice(-4).toUpperCase();
      const entries = Array.from({ length: count }).map((_, idx) => ({
        participantReference: refPrefix.trim()
          ? `${refPrefix.trim()}-${stamp}-${idx + 1}`
          : null,
        ageRange,
        attendanceStatus: "PRESENT" as const,
      }));

      const res = await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: selectedEventId,
          entries,
          syncEventCount: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error ?? "Échec de la déclaration.");
        return;
      }
      setFeedback(
        `${json.added} participation(s) anonymisée(s) enregistrée(s) et compteur synchronisé.`,
      );
      await loadData();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
          Participants & déclarations anonymisées
        </h1>
        <p className="text-sm text-[#64748B]">
          Suivi rigoureux distinguant participations cumulées et participants uniques, dans le respect de la minimisation des données.
        </p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-slate-500">
              Participations cumulées
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#082B59]">
              {data?.summary.cumulativeParticipations ?? 0}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Sur {data?.summary.eventsCompleted ?? 0} événements réalisés
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-slate-500">
              Références uniques suivies
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#00A8B8]">
              {data?.summary.uniqueTrackedReferences ?? 0}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Dédoublonnage par identifiant anonyme
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-slate-500">
              Uniques déclarés (événements)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#082B59]">
              {data?.summary.declaredUniqueEstimate ?? 0}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Consolidation des déclarations organisateurs
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-slate-500">
              Entrées anonymisées en base
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-[#164E8A]">
              {data?.summary.recordedAnonymizedEntries ?? 0}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Présences qualifiées par tranche d&apos;âge
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Transparence méthodologique & RGPD */}
      <Card className="border-cyan-200 bg-cyan-50/40">
        <CardContent className="pt-4 space-y-2 text-xs text-slate-700">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-[#082B59] shrink-0 mt-0.5" />
            <div>
              <strong>Participations cumulées :</strong>{" "}
              {data?.summary.methodology.cumulative}
            </div>
          </div>
          <div className="flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00A8B8] shrink-0 mt-0.5" />
            <div>
              <strong>Minimisation RGPD & Loi togolaise n° 2019-014 :</strong>{" "}
              {data?.summary.methodology.privacyNotice}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Formulaire de déclaration rapide */}
        <Card className="lg:col-span-5 border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#00A8B8]" />
              Déclarer des présences anonymisées
            </CardTitle>
            <CardDescription>
              Ajoutez un lot de participants sans collecter de données nominatives superflues.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleDeclareBatch} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Événement concerné *</Label>
                <Select
                  value={selectedEventId}
                  onValueChange={setSelectedEventId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un événement" />
                  </SelectTrigger>
                  <SelectContent>
                    {(data?.events ?? []).map((evt) => (
                      <SelectItem key={evt.id} value={evt.id}>
                        {evt.title} ({evt.communityName})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Nombre de présents *</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={countToAdd}
                    onChange={(e) => setCountToAdd(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Tranche d&apos;âge agrégée</Label>
                  <Select value={ageRange} onValueChange={setAgeRange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="<18">Moins de 18 ans</SelectItem>
                      <SelectItem value="18-24">18 - 24 ans</SelectItem>
                      <SelectItem value="25-34">25 - 34 ans</SelectItem>
                      <SelectItem value="35-44">35 - 44 ans</SelectItem>
                      <SelectItem value="45+">45 ans et plus</SelectItem>
                      <SelectItem value="NON_RENSEIGNE">Non renseigné</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Préfixe de référence anonymisée (facultatif)</Label>
                <Input
                  value={refPrefix}
                  onChange={(e) => setRefPrefix(e.target.value)}
                  placeholder="ANON-2026"
                />
              </div>

              {feedback && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
                  {feedback}
                </div>
              )}

              <Button
                type="submit"
                disabled={submitting || !selectedEventId}
                className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white"
              >
                <Plus className="mr-1.5 h-4 w-4" />
                {submitting ? "Enregistrement..." : "Enregistrer la déclaration"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Distribution démographique agrégée */}
        <Card className="lg:col-span-7 border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              Répartition agrégée par tranche d&apos;âge
            </CardTitle>
            <CardDescription>
              Données anonymisées issues des déclarations de présence.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {!data || data.ageDistribution.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                Aucune répartition par âge disponible.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.ageDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="ageRange" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Présents déclarés"
                    fill="#082B59"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tableau par événement */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59]">
            Détail de participation par événement
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-[#F8FAFC]">
              <TableRow>
                <TableHead>Événement</TableHead>
                <TableHead>Communauté</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="text-right">Cumulés</TableHead>
                <TableHead className="text-right">Uniques déclarés</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-sm text-slate-500">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : (
                (data?.events ?? []).map((e) => (
                  <TableRow key={e.id}>
                    <TableCell className="font-medium text-[#082B59]">{e.title}</TableCell>
                    <TableCell className="text-sm text-slate-600">{e.communityName}</TableCell>
                    <TableCell className="text-xs font-mono text-slate-500">
                      {e.startDate.slice(0, 10)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{e.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-[#082B59]">
                      {e.participantCount}
                    </TableCell>
                    <TableCell className="text-right text-slate-600">
                      {e.uniqueParticipantCount ?? "—"}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
