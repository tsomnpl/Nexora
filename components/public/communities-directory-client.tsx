"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useI18n } from "@/components/providers/locale-provider";
import { shortenPublicDescription } from "@/lib/public/copy";

type CommunityCard = {
  id: string;
  name: string;
  description: string;
  domain: string;
  location: string;
  eventsCount: number;
  membershipStatus: "EN_ATTENTE" | "ACCEPTEE" | "REFUSEE" | "SUSPENDUE" | null;
};

export function CommunitiesDirectoryClient({
  communities,
  signedIn,
}: {
  communities: CommunityCard[];
  signedIn: boolean;
}) {
  const { tt } = useI18n();
  const router = useRouter();
  const [items, setItems] = useState(communities);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    domain: "",
    description: "",
    email: "",
    location: "Lomé, Togo",
    responsibleName: "",
    responsibleEmail: "",
  });

  async function joinCommunity(id: string) {
    setError(null);
    setNotice(null);
    if (!signedIn) {
      router.push("/sign-in");
      return;
    }
    const res = await fetch(`/api/communities/${id}/memberships`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: null }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? tt("common.error"));
      return;
    }
    setItems((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, membershipStatus: "EN_ATTENTE" } : c,
      ),
    );
    setNotice(tt("communities.joinPending"));
  }

  async function submitRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!signedIn) {
      router.push("/sign-in");
      return;
    }
    const res = await fetch("/api/communities/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error ?? tt("common.error"));
      return;
    }
    setRequestOpen(false);
    setNotice(tt("communities.status.EN_ATTENTE"));
    setForm({
      name: "",
      domain: "",
      description: "",
      email: "",
      location: "Lomé, Togo",
      responsibleName: "",
      responsibleEmail: "",
    });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C6D7]">
            {tt("communities.eyebrow")}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#082B59] tracking-tight dark:text-[#E8EEF6]">
            {tt("communities.title")}
          </h1>
          <p className="text-[#475569] leading-relaxed dark:text-slate-300">
            {tt("communities.subtitle")}
          </p>
        </div>

        <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]">
              {tt("communities.requestCreate")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{tt("communities.requestCreate")}</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {tt("communities.requestCreateHint")}
            </p>
            <form onSubmit={submitRequest} className="space-y-3 pt-2">
              {(
                [
                  ["name", "Nom"],
                  ["domain", "Domaine"],
                  ["email", "Email"],
                  ["responsibleName", "Nom du contact"],
                  ["responsibleEmail", "Email du contact"],
                  ["location", "Localisation"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <Label htmlFor={key}>{label}</Label>
                  <Input
                    id={key}
                    required
                    value={form[key]}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, [key]: e.target.value }))
                    }
                  />
                </div>
              ))}
              <div className="space-y-1">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  required
                  minLength={10}
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                />
              </div>
              <Button type="submit" className="w-full bg-[#082B59] text-white">
                {tt("common.save")}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {notice && (
        <p className="text-sm text-emerald-700 dark:text-emerald-400">{notice}</p>
      )}
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => (
          <div
            key={c.id}
            className="border border-[#D8E0EA] p-5 space-y-3 dark:border-slate-700"
          >
            <Link
              href={`/public/communities/${c.id}`}
              className="space-y-3 block hover:opacity-90"
            >
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#164E8A] dark:text-[#00C6D7]">
                {c.domain}
              </div>
              <h2 className="text-lg font-bold text-[#082B59] dark:text-[#E8EEF6]">
                {c.name}
              </h2>
              <p className="text-sm text-[#475569] line-clamp-3 dark:text-slate-300">
                {shortenPublicDescription(c.description)}
              </p>
              <p className="text-xs text-[#64748B]">
                {tt("communities.eventsCount", { count: c.eventsCount })} ·{" "}
                {c.location}
              </p>
            </Link>
            <div>
              {c.membershipStatus === "ACCEPTEE" ? (
                <span className="text-xs font-semibold text-emerald-700">
                  {tt("communities.joined")}
                </span>
              ) : c.membershipStatus === "EN_ATTENTE" ? (
                <span className="text-xs font-semibold text-amber-700">
                  {tt("communities.joinPending")}
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => joinCommunity(c.id)}
                >
                  {tt("communities.join")}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
