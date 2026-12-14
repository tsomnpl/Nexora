"use client";

import React, { useState, useEffect } from "react";
import { Sparkles, TrendingUp, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ImpactResponse {
  summary: {
    eventsCompleted: number;
    cumulativeParticipations: number;
    uniqueTrackedReferences: number;
  };
  byCommunity: {
    communityId: string;
    communityName: string;
    domain: string;
    eventsCompleted: number;
    cumulativeParticipants: number;
  }[];
  events: {
    id: string;
    title: string;
    communityName: string;
    domain: string;
    eventType: string;
    startDate: string;
    status: string;
    participantCount: number;
    results: string | null;
  }[];
}

export function ImpactClient({ isAdmin }: { isAdmin: boolean }) {
  const [periodDays, setPeriodDays] = useState("365");
  const [data, setData] = useState<ImpactResponse | null>(null);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [runningAi, setRunningAi] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/participants?periodDays=${periodDays}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return;
        setData(json);
      });
    return () => {
      active = false;
    };
  }, [periodDays]);

  async function handleRunAiImpact() {
    setRunningAi(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/impact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodDays: Number(periodDays) }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setAiError(json.error ?? "Impossible de lancer l'analyse Rodium.AI.");
        return;
      }
      setAiResult(json.analysis);
    } finally {
      setRunningAi(false);
    }
  }

  const documentedResults = (data?.events ?? []).filter(
    (e) => e.status === "COMPLETED" && Boolean(e.results),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
            Mesure d&apos;impact & résultats documentés
          </h1>
          <p className="text-sm text-[#64748B]">
            Consolidation des résultats terrain par communauté, par domaine et par période.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={periodDays} onValueChange={setPeriodDays}>
            <SelectTrigger className="w-[170px] bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="90">90 derniers jours</SelectItem>
              <SelectItem value="180">6 derniers mois</SelectItem>
              <SelectItem value="365">12 derniers mois</SelectItem>
              <SelectItem value="730">24 derniers mois</SelectItem>
            </SelectContent>
          </Select>

          {isAdmin && (
            <Button
              onClick={handleRunAiImpact}
              disabled={runningAi}
              className="bg-[#082B59] hover:bg-[#164E8A] text-white"
            >
              <Sparkles className="mr-1.5 h-4 w-4 text-[#00C6D7]" />
              {runningAi ? "Analyse Rodium.AI..." : "Analyse d'impact Rodium.AI"}
            </Button>
          )}
        </div>
      </div>

      {aiError && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertDescription className="text-xs">{aiError}</AlertDescription>
        </Alert>
      )}

      {aiResult && (
        <Card className="border-[#00C6D7] bg-white shadow-md">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#00A8B8]" />
              Analyse d&apos;impact générée par Rodium.AI ({periodDays} jours)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="whitespace-pre-wrap text-sm text-slate-700 leading-relaxed">
              {aiResult}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Classement impact par communauté */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-[#00A8B8]" />
            Contribution par communauté (événements réalisés)
          </CardTitle>
          <CardDescription>
            Calcul direct depuis les enregistrements PostgreSQL sur la période sélectionnée.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!data || data.byCommunity.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Aucun résultat sur cette période.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {data.byCommunity.map((item) => (
                <div
                  key={item.communityId}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-sm text-[#082B59]">
                      {item.communityName}
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      {item.domain}
                    </Badge>
                  </div>
                  <div className="flex items-baseline justify-between pt-2">
                    <div>
                      <span className="text-2xl font-bold text-[#082B59]">
                        {item.cumulativeParticipants}
                      </span>
                      <span className="ml-1.5 text-xs text-slate-500">
                        participations
                      </span>
                    </div>
                    <span className="text-xs font-medium text-[#164E8A]">
                      {item.eventsCompleted} activité(s)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Résultats documentés */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Résultats terrain documentés ({documentedResults.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {documentedResults.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Aucun résultat documenté sur la période.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {documentedResults.map((e) => (
                <div key={e.id} className="py-3.5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold text-sm text-[#082B59]">
                      {e.title}
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Badge className="bg-[#082B59]/10 text-[#082B59] hover:bg-[#082B59]/15">
                        {e.communityName}
                      </Badge>
                      <span className="font-semibold text-emerald-700">
                        {e.participantCount} participants
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">{e.results}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
