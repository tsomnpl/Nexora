"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/providers/locale-provider";

type MembershipRow = {
  id: string;
  status: "EN_ATTENTE" | "ACCEPTEE" | "REFUSEE" | "SUSPENDUE";
  canCreateEvents: boolean;
  message: string | null;
  user: { id: string; fullName: string; email: string };
};

export function MembershipsPanel({
  communityId,
  initialMemberships = [],
}: {
  communityId: string;
  initialMemberships?: MembershipRow[];
}) {
  const { tt } = useI18n();
  const [rows, setRows] = useState<MembershipRow[]>(initialMemberships);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/communities/${communityId}/memberships`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "error");
      setRows(data.memberships ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : tt("common.error"));
    } finally {
      setLoading(false);
    }
  }

  async function decide(
    membershipId: string,
    decision: "ACCEPTEE" | "REFUSEE" | "SUSPENDUE",
    canCreateEvents?: boolean,
  ) {
    setError(null);
    const res = await fetch(
      `/api/communities/${communityId}/memberships/${membershipId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, canCreateEvents }),
      },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? tt("common.error"));
      return;
    }
    await load();
  }

  async function toggleCreate(membershipId: string, canCreateEvents: boolean) {
    setError(null);
    const res = await fetch(
      `/api/communities/${communityId}/memberships/${membershipId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ canCreateEvents }),
      },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? tt("common.error"));
      return;
    }
    await load();
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#082B59] dark:text-[#00C6D7]">
          Adhésions
        </h3>
        <Button size="sm" variant="outline" onClick={() => void load()} disabled={loading}>
          {loading ? tt("common.loading") : "Actualiser"}
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {rows.length === 0 && (
        <p className="text-sm text-slate-500">
          Aucune demande pour le moment. Cliquez sur Actualiser pour charger.
        </p>
      )}
      <ul className="space-y-3">
        {rows.map((m) => (
          <li
            key={m.id}
            className="border border-[#D8E0EA] p-3 space-y-2 dark:border-slate-700"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">{m.user.fullName}</p>
                <p className="text-xs text-slate-500">{m.user.email}</p>
              </div>
              <Badge variant="outline">{m.status}</Badge>
            </div>
            {m.message && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {m.message}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {m.status === "EN_ATTENTE" && (
                <>
                  <Button
                    size="sm"
                    onClick={() => decide(m.id, "ACCEPTEE", false)}
                  >
                    {tt("membership.accept")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => decide(m.id, "REFUSEE")}
                  >
                    {tt("membership.refuse")}
                  </Button>
                </>
              )}
              {m.status === "ACCEPTEE" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => toggleCreate(m.id, !m.canCreateEvents)}
                  >
                    {m.canCreateEvents
                      ? tt("membership.revokeCreate")
                      : tt("membership.grantCreate")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => decide(m.id, "SUSPENDUE")}
                  >
                    {tt("membership.suspend")}
                  </Button>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
