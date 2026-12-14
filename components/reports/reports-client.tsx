"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  FileDown,
  FileSpreadsheet,
  Plus,
  Eye,
  Sparkles,
  FileBarChart2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface ReportItem {
  id: string;
  title: string;
  type: string;
  periodStart: string;
  periodEnd: string;
  executiveSummary: string;
  contentMarkdown: string;
  generatedByAI: boolean;
  createdAt: string;
  community: { id: string; name: string } | null;
  createdBy: { fullName: string } | null;
}

const REPORT_TYPE_LABELS: Record<string, string> = {
  MONTHLY: "Mensuel",
  QUARTERLY: "Trimestriel",
  ANNUAL: "Annuel",
  COMMUNITY: "Par communauté",
  EVENT: "Par événement",
  CUSTOM: "Personnalisé",
};

export function ReportsClient({
  isAdmin,
  communities,
}: {
  isAdmin: boolean;
  communities: { id: string; name: string }[];
}) {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [previewReport, setPreviewReport] = useState<ReportItem | null>(null);
  const [aiWarning, setAiWarning] = useState<string | null>(null);

  const [form, setForm] = useState(() => {
    const now = new Date();
    const past = new Date(now.getTime() - 180 * 86400_000);
    return {
      title: `Bilan institutionnel NEXORA — ${now.toISOString().slice(0, 7)}`,
      type: "QUARTERLY",
      periodStart: past.toISOString().slice(0, 10),
      periodEnd: now.toISOString().slice(0, 10),
      communityId: "all",
      observations: "",
      recommendations: "",
      useAI: false,
    };
  });

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reports");
      if (res.ok) {
        const data = await res.json();
        setReports(data.reports ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/reports")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setReports(data.reports ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setAiWarning(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          communityId: form.communityId === "all" ? null : form.communityId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiWarning(data.error ?? "Impossible de générer le rapport.");
        return;
      }
      if (data.aiWarning) {
        setAiWarning(
          `Rapport chiffré créé depuis PostgreSQL. Note Rodium.AI : ${data.aiWarning}`,
        );
      }
      setCreateOpen(false);
      await loadReports();
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
            Rapports institutionnels & exports
          </h1>
          <p className="text-sm text-[#64748B]">
            Production de bilans officiels PDF à l&apos;identité NEXORA et exports CSV vérifiés depuis PostgreSQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a href="/api/reports/export-csv?dataset=events">
            <Button variant="outline" size="sm" className="bg-white">
              <FileSpreadsheet className="mr-1.5 h-4 w-4 text-emerald-700" />
              CSV Événements
            </Button>
          </a>
          <a href="/api/reports/export-csv?dataset=communities">
            <Button variant="outline" size="sm" className="bg-white">
              <FileSpreadsheet className="mr-1.5 h-4 w-4 text-[#164E8A]" />
              CSV Communautés
            </Button>
          </a>
          {isAdmin && (
            <a href="/api/reports/export-csv?dataset=conventions">
              <Button variant="outline" size="sm" className="bg-white">
                <FileSpreadsheet className="mr-1.5 h-4 w-4 text-[#082B59]" />
                CSV Conventions
              </Button>
            </a>
          )}

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
                <Plus className="mr-1.5 h-4 w-4" />
                Générer un rapport
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-[#082B59]">
                  Produire un rapport institutionnel
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleGenerate} className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Titre du rapport *</Label>
                  <Input
                    required
                    value={form.title}
                    onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Type de rapport</Label>
                    <Select
                      value={form.type}
                      onValueChange={(v) => setForm((s) => ({ ...s, type: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="MONTHLY">Mensuel</SelectItem>
                        <SelectItem value="QUARTERLY">Trimestriel</SelectItem>
                        <SelectItem value="ANNUAL">Annuel</SelectItem>
                        <SelectItem value="COMMUNITY">Par communauté</SelectItem>
                        <SelectItem value="CUSTOM">Personnalisé</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {isAdmin && (
                    <div className="space-y-1.5">
                      <Label>Périmètre communautaire</Label>
                      <Select
                        value={form.communityId}
                        onValueChange={(v) =>
                          setForm((s) => ({ ...s, communityId: v }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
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
                    </div>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Début de période *</Label>
                    <Input
                      type="date"
                      required
                      value={form.periodStart}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, periodStart: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Fin de période *</Label>
                    <Input
                      type="date"
                      required
                      value={form.periodEnd}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, periodEnd: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Observations institutionnelles</Label>
                  <Textarea
                    rows={2}
                    value={form.observations}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, observations: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Recommandations</Label>
                  <Textarea
                    rows={2}
                    value={form.recommendations}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, recommendations: e.target.value }))
                    }
                  />
                </div>

                {isAdmin && (
                  <div className="flex items-center justify-between rounded-lg border border-cyan-200 bg-cyan-50/40 p-3">
                    <div>
                      <div className="text-sm font-medium text-[#082B59] flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 text-[#00A8B8]" />
                        Synthèse narrative via Rodium.AI
                      </div>
                      <div className="text-xs text-slate-600">
                        Les chiffres proviennent toujours du backend PostgreSQL.
                      </div>
                    </div>
                    <Switch
                      checked={form.useAI}
                      onCheckedChange={(v) => setForm((s) => ({ ...s, useAI: v }))}
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCreateOpen(false)}
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={creating}
                    className="bg-[#082B59] hover:bg-[#164E8A] text-white"
                  >
                    {creating ? "Génération en cours..." : "Produire le rapport"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {aiWarning && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900">
          <AlertDescription className="text-xs">{aiWarning}</AlertDescription>
        </Alert>
      )}

      {/* Historique des rapports */}
      <div className="grid gap-4 md:grid-cols-2">
        {loading ? (
          <Card className="md:col-span-2">
            <CardContent className="py-10 text-center text-sm text-slate-500">
              Chargement des rapports...
            </CardContent>
          </Card>
        ) : reports.length === 0 ? (
          <Card className="md:col-span-2 border-dashed">
            <CardContent className="py-12 text-center text-sm text-slate-500">
              Aucun rapport généré pour le moment. Cliquez sur « Générer un rapport ».
            </CardContent>
          </Card>
        ) : (
          reports.map((rep) => (
            <Card key={rep.id} className="border-slate-200 shadow-sm flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge className="bg-[#082B59]/10 text-[#082B59] hover:bg-[#082B59]/15">
                    {REPORT_TYPE_LABELS[rep.type] ?? rep.type}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    {rep.generatedByAI && (
                      <Badge className="bg-[#00C6D7]/20 text-[#082B59] hover:bg-[#00C6D7]/25">
                        <Sparkles className="mr-1 h-3 w-3" />
                        Rodium.AI
                      </Badge>
                    )}
                    <span className="text-xs text-slate-400">
                      {rep.createdAt.slice(0, 10)}
                    </span>
                  </div>
                </div>
                <CardTitle className="pt-2 text-base text-[#082B59] flex items-center gap-2">
                  <FileBarChart2 className="h-4 w-4 text-[#00A8B8] shrink-0" />
                  {rep.title}
                </CardTitle>
                <CardDescription className="text-xs">
                  Période : {rep.periodStart.slice(0, 10)} → {rep.periodEnd.slice(0, 10)}
                  {rep.community ? ` · ${rep.community.name}` : " · Toutes communautés"}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between gap-4">
                <p className="text-sm text-slate-600 line-clamp-3">
                  {rep.executiveSummary}
                </p>
                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPreviewReport(rep)}
                    className="flex-1"
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Prévisualiser
                  </Button>
                  <a href={`/api/reports/${rep.id}/pdf`} className="flex-1">
                    <Button
                      size="sm"
                      className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white"
                    >
                      <FileDown className="mr-1.5 h-3.5 w-3.5 text-[#00C6D7]" />
                      Télécharger PDF
                    </Button>
                  </a>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Modal prévisualisation */}
      <Dialog
        open={Boolean(previewReport)}
        onOpenChange={(open) => !open && setPreviewReport(null)}
      >
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
          {previewReport && (
            <>
              <DialogHeader>
                <DialogTitle className="text-[#082B59]">
                  {previewReport.title}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="rounded-lg bg-[#F3F6FA] p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed font-sans">
                  {previewReport.contentMarkdown}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setPreviewReport(null)}
                  >
                    Fermer
                  </Button>
                  <a href={`/api/reports/${previewReport.id}/pdf`}>
                    <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
                      <FileDown className="mr-1.5 h-4 w-4 text-[#00C6D7]" />
                      Exporter en PDF NEXORA
                    </Button>
                  </a>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
