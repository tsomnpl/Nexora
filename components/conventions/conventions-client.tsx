"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Download,
  Lock,
  Upload,
  AlertTriangle,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ConventionItem {
  id: string;
  reference: string;
  title: string;
  objective: string;
  description: string;
  communityId: string;
  community: { id: string; name: string; domain: string };
  signatureDate: string | null;
  startDate: string;
  endDate: string;
  status: string;
  observations: string | null;
  isSharedWithCommunity: boolean;
  isDemo: boolean;
  expiry: {
    daysRemaining: number;
    alertLevel:
      | "EXPIRED"
      | "URGENT_7"
      | "URGENT_30"
      | "WARNING_60"
      | "NOTICE_90"
      | "OK";
    alertLabel: string;
  };
  document: {
    id: string;
    title: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
  } | null;
}

const EXPIRY_STYLE: Record<string, string> = {
  EXPIRED: "bg-red-100 text-red-700 border-red-200",
  URGENT_7: "bg-red-100 text-red-800 border-red-400 font-semibold",
  URGENT_30: "bg-red-50 text-red-700 border-red-300 font-semibold",
  WARNING_60: "bg-amber-100 text-amber-800 border-amber-200",
  NOTICE_90: "bg-sky-100 text-sky-800 border-sky-200",
  OK: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export function ConventionsClient({
  isAdmin,
  communities,
}: {
  isAdmin: boolean;
  communities: { id: string; name: string }[];
}) {
  const [conventions, setConventions] = useState<ConventionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const [form, setForm] = useState(() => {
    const now = new Date();
    const nextYear = new Date(now.getTime() + 365 * 86400_000);
    return {
      reference: `CONV-${now.getFullYear()}-001`,
      title: "",
      objective: "",
      description: "",
      communityId: communities[0]?.id ?? "",
      signatureDate: now.toISOString().slice(0, 10),
      startDate: now.toISOString().slice(0, 10),
      endDate: nextYear.toISOString().slice(0, 10),
      status: "ACTIVE",
      observations: "",
      isSharedWithCommunity: false,
    };
  });

  const loadConventions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "all") qs.set("status", statusFilter);
      const res = await fetch(`/api/conventions?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setConventions(data.conventions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams();
    if (statusFilter !== "all") qs.set("status", statusFilter);
    fetch(`/api/conventions?${qs.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setConventions(data.conventions ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/conventions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible de créer la convention.");
        return;
      }
      setCreateOpen(false);
      await loadConventions();
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleShare(conv: ConventionItem) {
    const res = await fetch(`/api/conventions/${conv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        isSharedWithCommunity: !conv.isSharedWithCommunity,
      }),
    });
    if (res.ok) await loadConventions();
  }

  async function handleUploadFile(conv: ConventionItem, file: File) {
    setUploadingId(conv.id);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", `Convention ${conv.reference}`);
      fd.append("communityId", conv.communityId);
      fd.append("conventionId", conv.id);
      fd.append("isSharedWithCommunity", String(conv.isSharedWithCommunity));
      const res = await fetch("/api/documents", { method: "POST", body: fd });
      if (!res.ok) {
        const data = await res.json();
        alert(data.error ?? "Échec du téléversement.");
      } else {
        await loadConventions();
      }
    } finally {
      setUploadingId(null);
    }
  }

  async function handleSecureDownload(documentId: string) {
    const res = await fetch(`/api/documents/${documentId}/signed-url`, {
      method: "POST",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error ?? "Accès au document refusé.");
      return;
    }
    const { downloadUrl } = await res.json();
    window.open(downloadUrl, "_blank", "noopener,noreferrer");
  }

  const urgentCount = conventions.filter(
    (c) =>
      c.expiry.alertLevel === "EXPIRED" ||
      c.expiry.alertLevel === "URGENT_7" ||
      c.expiry.alertLevel === "URGENT_30" ||
      c.expiry.alertLevel === "WARNING_60",
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
            {isAdmin
              ? "Registre sécurisé des conventions"
              : "Conventions & documents autorisés"}
          </h1>
          <p className="text-sm text-[#64748B]">
            Stockage strictement privé, suivi automatique des échéances (90 / 60 / 30 jours) et téléchargements par liens signés.
          </p>
        </div>

        {isAdmin && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
                <Plus className="mr-1.5 h-4 w-4" />
                Nouvelle convention
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-[#082B59]">
                  Enregistrer une convention de collaboration
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                {error && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                    {error}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Référence *</Label>
                    <Input
                      required
                      value={form.reference}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, reference: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Communauté *</Label>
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
                        {communities.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Intitulé *</Label>
                  <Input
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, title: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Objet *</Label>
                  <Input
                    required
                    value={form.objective}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, objective: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Description *</Label>
                  <Textarea
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((s) => ({ ...s, description: e.target.value }))
                    }
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Signature</Label>
                    <Input
                      type="date"
                      value={form.signatureDate}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, signatureDate: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Début *</Label>
                    <Input
                      type="date"
                      required
                      value={form.startDate}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, startDate: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Fin *</Label>
                    <Input
                      type="date"
                      required
                      value={form.endDate}
                      onChange={(e) =>
                        setForm((s) => ({ ...s, endDate: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Autoriser la consultation par le responsable
                    </div>
                    <div className="text-xs text-slate-500">
                      Par défaut, une convention reste strictement réservée à l&apos;administrateur.
                    </div>
                  </div>
                  <Switch
                    checked={form.isSharedWithCommunity}
                    onCheckedChange={(v) =>
                      setForm((s) => ({ ...s, isSharedWithCommunity: v }))
                    }
                  />
                </div>

                <div className="flex justify-end gap-2">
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
                    {creating ? "Enregistrement..." : "Enregistrer"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Bandeau sécurité contractuelle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#082B59]/15 bg-[#082B59]/[0.04] px-4 py-3 text-xs text-slate-700">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#082B59] shrink-0" />
          <span>
            <strong>Cloisonnement contractuel actif :</strong> aucune convention n&apos;est accessible publiquement. Chaque téléchargement génère une URL signée HMAC valable 5 minutes et vérifie votre rôle côté serveur.
          </span>
        </div>
        {urgentCount > 0 && (
          <Badge className="bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-100">
            <AlertTriangle className="mr-1 h-3 w-3" />
            {urgentCount} échéance(s) prioritaire(s)
          </Badge>
        )}
      </div>

      {/* Filtre statut */}
      <div className="flex items-center gap-3">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[210px] bg-white">
            <SelectValue placeholder="Filtrer par statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="ACTIVE">Actives</SelectItem>
            <SelectItem value="EXPIRING">Arrivant à échéance</SelectItem>
            <SelectItem value="EXPIRED">Expirées</SelectItem>
            <SelectItem value="RENEWED">Renouvelées</SelectItem>
            <SelectItem value="DRAFT">Brouillons</SelectItem>
            <SelectItem value="TERMINATED">Résiliées</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-[#F8FAFC]">
              <TableRow>
                <TableHead>Référence & Intitulé</TableHead>
                <TableHead>Communauté</TableHead>
                <TableHead>Période</TableHead>
                <TableHead>Alerte échéance</TableHead>
                <TableHead>Statut</TableHead>
                {isAdmin && <TableHead>Partage</TableHead>}
                <TableHead className="text-right">Document privé</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 7 : 6} className="py-10 text-center text-sm text-slate-500">
                    Chargement du registre...
                  </TableCell>
                </TableRow>
              ) : conventions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 7 : 6} className="py-10 text-center text-sm text-slate-500">
                    Aucune convention accessible sur votre périmètre.
                  </TableCell>
                </TableRow>
              ) : (
                conventions.map((conv) => (
                  <TableRow key={conv.id}>
                    <TableCell className="max-w-[260px]">
                      <div className="font-mono text-xs font-bold text-[#164E8A]">
                        {conv.reference}
                      </div>
                      <div className="font-semibold text-sm text-[#082B59] truncate">
                        {conv.title}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-slate-700">
                      {conv.community.name}
                    </TableCell>
                    <TableCell className="text-xs font-mono text-slate-600">
                      {conv.startDate.slice(0, 10)} → {conv.endDate.slice(0, 10)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={EXPIRY_STYLE[conv.expiry.alertLevel]}
                      >
                        {conv.expiry.alertLabel}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{conv.status}</Badge>
                    </TableCell>
                    {isAdmin && (
                      <TableCell>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleToggleShare(conv)}
                          className="h-7 px-2 text-xs"
                        >
                          {conv.isSharedWithCommunity ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <Eye className="h-3.5 w-3.5" />
                              Partagée
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <EyeOff className="h-3.5 w-3.5" />
                              Admin seul
                            </span>
                          )}
                        </Button>
                      </TableCell>
                    )}
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {conv.document ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSecureDownload(conv.document!.id)}
                            className="h-7 px-2.5 text-xs border-[#082B59]/30 text-[#082B59]"
                          >
                            <Download className="mr-1 h-3.5 w-3.5 text-[#00A8B8]" />
                            Télécharger
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400 mr-1">
                            Aucun fichier
                          </span>
                        )}
                        {isAdmin && (
                          <label className="inline-flex cursor-pointer items-center rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50">
                            <Upload className="mr-1 h-3 w-3" />
                            {uploadingId === conv.id ? "..." : "Joindre"}
                            <input
                              type="file"
                              className="hidden"
                              accept=".pdf,.txt,.docx,.png,.jpg,.jpeg"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleUploadFile(conv, file);
                                e.target.value = "";
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card className="border-slate-200 bg-white/70">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-[#082B59] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00A8B8]" />
            Règles d&apos;alertes automatiques
          </CardTitle>
          <CardDescription className="text-xs">
            Seuils surveillés en continu côté serveur (UTC / Africa/Lome) : 90 jours (préavis), 60 jours (renouvellement à préparer), 30 jours (urgence critique), et expiration dépassée.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
