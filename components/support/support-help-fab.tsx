"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { LifeBuoy, Send, X, MessageCircle, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SupportTicketForm } from "@/components/support/support-ticket-form";

type ChatItem = {
  id: string;
  question: string;
  answer?: string;
  error?: string;
  status: "loading" | "done" | "error";
};

type Mode = "faq" | "ticket";

export function SupportHelpFab({
  signedIn,
  defaultName,
  defaultEmail,
}: {
  signedIn?: boolean;
  defaultName?: string;
  defaultEmail?: string;
} = {}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("faq");
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<ChatItem[]>([]);
  const [topics, setTopics] = useState<Array<{ id: string; question: string }>>(
    [],
  );

  useEffect(() => {
    if (!open) return;
    fetch("/api/ai/support")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.topics) setTopics(data.topics.slice(0, 5));
      })
      .catch(() => undefined);
  }, [open]);

  async function ask(prompt?: string) {
    const q = (prompt ?? question).trim();
    if (!q || sending) return;
    setQuestion("");
    setSending(true);
    const id = `fab-${crypto.randomUUID()}`;
    setHistory((prev) =>
      [{ id, question: q, status: "loading" as const }, ...prev].slice(0, 8),
    );

    try {
      const res = await fetch("/api/ai/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      setHistory((prev) =>
        prev.map((item) =>
          item.id === id
            ? !res.ok || !data.ok
              ? {
                  ...item,
                  status: "error",
                  error: data.error ?? "Réponse indisponible.",
                }
              : { ...item, status: "done", answer: data.content }
            : item,
        ),
      );
    } catch {
      setHistory((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, status: "error", error: "Erreur réseau." }
            : item,
        ),
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open ? (
        <div className="w-[min(100vw-2rem,22rem)] rounded-[8px] border border-[#D8E0EA] bg-white shadow-[0_8px_30px_rgba(8,43,89,0.12)] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#D8E0EA] bg-[#082B59] px-3 py-2.5 text-white">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <LifeBuoy className="h-4 w-4 text-[#00C6D7]" />
              Aide NEXORA
            </div>
            <button
              type="button"
              aria-label="Fermer l’aide"
              onClick={() => setOpen(false)}
              className="rounded-[4px] p-1 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex border-b border-[#D8E0EA]">
            <button
              type="button"
              onClick={() => setMode("faq")}
              className={`flex-1 px-2 py-2 text-[11px] font-semibold ${
                mode === "faq"
                  ? "bg-[#F3F6FA] text-[#082B59]"
                  : "text-[#64748B]"
              }`}
            >
              Questions fréquentes
            </button>
            <button
              type="button"
              onClick={() => setMode("ticket")}
              className={`flex-1 px-2 py-2 text-[11px] font-semibold inline-flex items-center justify-center gap-1 ${
                mode === "ticket"
                  ? "bg-[#F3F6FA] text-[#082B59]"
                  : "text-[#64748B]"
              }`}
            >
              <Ticket className="h-3 w-3" />
              Autre problème / Contacter le support
            </button>
          </div>

          {mode === "ticket" ? (
            <div className="max-h-[22rem] overflow-y-auto p-3">
              <SupportTicketForm
                source="help-fab"
                compact
                signedIn={signedIn}
                defaultName={defaultName}
                defaultEmail={defaultEmail}
              />
            </div>
          ) : (
            <>
              <div className="max-h-72 space-y-2 overflow-y-auto p-3">
                {topics.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {topics.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => ask(t.question)}
                        className="rounded-[4px] border border-[#D8E0EA] bg-[#F3F6FA] px-2 py-1 text-[11px] text-[#082B59] hover:border-[#082B59]"
                      >
                        {t.question}
                      </button>
                    ))}
                  </div>
                ) : null}

                {history.length === 0 ? (
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    Posez une question, ou ouvrez « Autre problème / Contacter
                    le support » pour créer un ticket.{" "}
                    <Link href="/aide" className="text-[#164E8A] underline">
                      Page Aide
                    </Link>
                  </p>
                ) : (
                  history.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-xs space-y-1"
                    >
                      <div className="font-semibold text-[#082B59]">
                        {item.question}
                      </div>
                      {item.status === "loading" ? (
                        <div className="text-[#64748B]">Recherche…</div>
                      ) : null}
                      {item.status === "error" ? (
                        <div className="text-red-700">{item.error}</div>
                      ) : null}
                      {item.status === "done" ? (
                        <div className="whitespace-pre-wrap text-[#475569] leading-relaxed">
                          {item.answer}
                        </div>
                      ) : null}
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-[#D8E0EA] p-2.5 space-y-2">
                <Textarea
                  rows={2}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Votre question…"
                  className="rounded-[6px] text-xs"
                />
                <Button
                  size="sm"
                  disabled={sending || question.trim().length < 3}
                  onClick={() => ask()}
                  className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]"
                >
                  Envoyer
                  <Send className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            </>
          )}
        </div>
      ) : null}

      <button
        type="button"
        aria-label="Ouvrir l’aide NEXORA"
        onClick={() => setOpen((v) => !v)}
        className="flex h-12 w-12 items-center justify-center rounded-[8px] bg-[#082B59] text-[#00C6D7] shadow-[0_6px_20px_rgba(8,43,89,0.25)] hover:bg-[#164E8A] transition-colors"
      >
        {open ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageCircle className="h-5 w-5" />
        )}
      </button>
    </div>
  );
}
