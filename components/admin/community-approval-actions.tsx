"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/components/providers/locale-provider";

export function CommunityApprovalActions({
  communityId,
  status,
  onDone,
}: {
  communityId: string;
  status: string;
  onDone?: () => void;
}) {
  const { tt } = useI18n();
  const [adminUserId, setAdminUserId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (status !== "EN_ATTENTE") return null;

  async function review(decision: "APPROUVEE" | "REFUSEE") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/communities/${communityId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          rejectionReason: decision === "REFUSEE" ? reason : null,
          adminUserId: decision === "APPROUVEE" && adminUserId ? adminUserId : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? tt("common.error"));
      onDone?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : tt("common.error"));
    } finally {
      setBusy(false);
    }
  }

  async function designate() {
    if (!adminUserId.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/communities/${communityId}/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminUserId: adminUserId.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? tt("common.error"));
      onDone?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : tt("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2 border border-[#D8E0EA] p-3 dark:border-slate-700">
      <div className="space-y-1">
        <Label htmlFor={`admin-${communityId}`}>
          {tt("admin.designateAdmin")} (user id)
        </Label>
        <Input
          id={`admin-${communityId}`}
          value={adminUserId}
          onChange={(e) => setAdminUserId(e.target.value)}
          placeholder="cuid utilisateur"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`reason-${communityId}`}>Motif de refus</Label>
        <Input
          id={`reason-${communityId}`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          disabled={busy}
          onClick={() => review("APPROUVEE")}
        >
          {tt("admin.approveCommunity")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => review("REFUSEE")}
        >
          {tt("admin.refuseCommunity")}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={designate}>
          {tt("admin.designateAdmin")}
        </Button>
      </div>
    </div>
  );
}
