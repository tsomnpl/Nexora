"use client";

import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { buildCsvDocument } from "@/lib/exports/csv";

type Row = {
  id: string;
  confirmationCode: string;
  fullName: string;
  email: string;
  phone: string | null;
  organization: string | null;
  status: string;
  createdAt: string;
  event: { id: string; title: string; startDate: string };
};

export function AdminRegistrationsClient({
  initial,
  isAdmin,
}: {
  initial: Row[];
  isAdmin: boolean;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return initial;
    return initial.filter(
      (r) =>
        r.fullName.toLowerCase().includes(needle) ||
        r.email.toLowerCase().includes(needle) ||
        r.event.title.toLowerCase().includes(needle) ||
        r.confirmationCode.toLowerCase().includes(needle),
    );
  }, [initial, q]);

  function exportCsv() {
    const csv = buildCsvDocument(
      ["code", "nom", "email", "telephone", "organisation", "statut", "evenement", "date"],
      filtered.map((r) => [
        r.confirmationCode,
        r.fullName,
        r.email,
        r.phone ?? "",
        r.organization ?? "",
        r.status,
        r.event.title,
        r.createdAt,
      ]),
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nexora-inscriptions.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#082B59]">Inscriptions</h1>
          <p className="text-sm text-[#64748B]">
            {isAdmin
              ? "Toutes les inscriptions publiques."
              : "Inscriptions aux événements de votre communauté."}{" "}
            Données personnelles hors portail public.
          </p>
        </div>
        <Button
          onClick={exportCsv}
          variant="outline"
          className="rounded-[6px]"
          disabled={filtered.length === 0}
        >
          Export CSV
        </Button>
      </div>

      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Rechercher…"
        className="max-w-md rounded-[6px]"
      />

      <div className="border border-[#D8E0EA] overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Participant</TableHead>
              <TableHead>Événement</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-slate-500 py-8">
                  Aucune inscription.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-mono text-xs">
                    {r.confirmationCode}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-[#082B59]">{r.fullName}</div>
                    <div className="text-xs text-[#64748B]">{r.email}</div>
                  </TableCell>
                  <TableCell className="text-sm">{r.event.title}</TableCell>
                  <TableCell className="text-xs">{r.status}</TableCell>
                  <TableCell className="text-xs text-[#64748B]">
                    {new Date(r.createdAt).toLocaleString("fr-FR")}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
