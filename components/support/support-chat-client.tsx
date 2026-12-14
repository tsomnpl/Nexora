"use client";

import React, { useEffect, useState } from "react";
import {
  LifeBuoy,
  Send,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { SupportTicketForm } from "@/components/support/support-ticket-form";

type ChatItem = {
  id: string;
  question: string;
  answer?: string;
  error?: string;
  source?: string;
  status: "loading" | "done" | "error";
};

export function SupportChatClient({
  rodiumConfigured,
  defaultName,
  defaultEmail,
  signedIn,
}: {
  rodiumConfigured: boolean;
  defaultName?: string;
  defaultEmail?: string;
  signedIn?: boolean;
}) {
  const [topics, setTopics] = useState<Array<{ id: string; question: string }>>(
    [],
  );
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState<ChatItem[]>([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetch("/api/ai/support")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.topics) setTopics(data.topics);
      })
      .catch(() => undefined);
  }, []);

  async function ask(prompt?: string) {
    const q = (prompt ?? question).trim();
    if (!q || sending) return;
    setQuestion("");
    setSending(true);
    const id = `help-${crypto.randomUUID()}`;
    setHistory((prev) => [{ id, question: q, status: "loading" }, ...prev]);

    try {
      const res = await fetch("/api/ai/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setHistory((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: "error",
                  error: data.error ?? "Impossible d’obtenir une réponse d’aide.",
                }
              : item,
          ),
        );
      } else {
        setHistory((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: "done",
                  answer: data.content,
                  source: data.source,
                }
              : item,
          ),
        );
      }
    } catch {
      setHistory((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "error",
                error: "Erreur réseau lors de l’appel à l’assistant d’aide.",
              }
            : item,
        ),
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <LifeBuoy className="h-5 w-5 text-[#00A3B4]" />
          <h1 className="text-2xl font-bold text-[#082B59]">
            Aide & résolution de problèmes
          </h1>
        </div>
        <p className="text-sm text-[#64748B] max-w-2xl">
          Posez une question sur l’usage de NEXORA (connexion, rôles,
          événements, exports). Les fiches d’aide restent disponibles hors ligne ;
          l’assistant peut reformuler les réponses sans accéder aux documents
          confidentiels.
        </p>
      </div>

      <Alert className="rounded-[6px] border-[#D8E0EA] bg-[#F3F6FA]">
        <AlertDescription className="text-xs text-[#475569]">
          {rodiumConfigured
            ? "Assistant enrichi disponible : les réponses d’aide peuvent être reformulées."
            : "Mode fiches d’aide locales : l’assistant avancé n’est pas nécessaire pour ces réponses."}
        </AlertDescription>
      </Alert>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 border-[#D8E0EA] rounded-[8px]">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              Sujets fréquents
            </CardTitle>
            <CardDescription>
              Cliquez pour préremplir une question type.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {topics.map((topic) => (
              <button
                key={topic.id}
                type="button"
                onClick={() => ask(topic.question)}
                className="w-full rounded-[6px] border border-[#D8E0EA] bg-white px-3 py-2 text-left text-sm text-[#082B59] hover:border-[#082B59] transition-colors"
              >
                {topic.question}
              </button>
            ))}
          </CardContent>
        </Card>

        <div className="lg:col-span-8 space-y-4">
          <Card className="border-[#D8E0EA] rounded-[8px]">
            <CardContent className="pt-6 space-y-3">
              <Textarea
                rows={4}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ex. : Je n’arrive pas à valider un événement / l’export CSV est vide…"
                className="rounded-[6px]"
              />
              <div className="flex justify-end">
                <Button
                  onClick={() => ask()}
                  disabled={sending || question.trim().length < 3}
                  className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]"
                >
                  Envoyer
                  <Send className="ml-1.5 h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {history.length === 0 ? (
              <p className="text-sm text-[#64748B]">
                Aucune conversation pour le moment. Choisissez un sujet ou
                posez votre question.
              </p>
            ) : (
              history.map((item) => (
                <Card
                  key={item.id}
                  className="border-[#D8E0EA] rounded-[8px] border-t-2 border-t-[#082B59]"
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm text-[#082B59]">
                      {item.question}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-[#475569] space-y-2">
                    {item.status === "loading" ? (
                      <p className="text-[#64748B]">Recherche d’une réponse…</p>
                    ) : null}
                    {item.status === "error" ? (
                      <div className="flex items-start gap-2 text-red-700">
                        <XCircle className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>{item.error}</span>
                      </div>
                    ) : null}
                    {item.status === "done" ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-[#164E8A]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Source : {item.source ?? "aide"}
                        </div>
                        <div className="whitespace-pre-wrap leading-relaxed">
                          {item.answer}
                        </div>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          <div className="flex items-start gap-2 text-xs text-[#64748B]">
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            Ne collez jamais de clés API ou secrets dans ce chat.
          </div>

          <Card className="border-[#D8E0EA] rounded-[8px] border-t-2 border-t-[#00C6D7]">
            <CardHeader>
              <CardTitle className="text-base text-[#082B59]">
                Autre problème / Contacter le support
              </CardTitle>
              <CardDescription>
                Ticket interne NEXORA — notifications PostgreSQL aux
                administrateurs, sans e-mail externe.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SupportTicketForm
                source="aide-page"
                defaultName={defaultName}
                defaultEmail={defaultEmail}
                signedIn={signedIn}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
