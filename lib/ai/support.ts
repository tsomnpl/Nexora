import type { Prisma } from "@/generated/prisma/client";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { isAdmin, isResponsable, AuthorizationError } from "@/lib/permissions/rbac";
import { callRodiumChat, type RodiumCallResult } from "@/lib/ai/rodium";
import { SUPPORT_HELP_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { isRodiumConfigured } from "@/lib/auth/config";
import { recordAuditLog } from "@/lib/audit/logger";

export type SupportFaqHit = {
  id: string;
  question: string;
  answer: string;
  score: number;
};

const SUPPORT_FAQ: Array<{ id: string; keywords: string[]; question: string; answer: string }> = [
  {
    id: "login",
    keywords: ["connexion", "connecter", "login", "clerk", "compte", "mot de passe", "sign-in"],
    question: "Je n’arrive pas à me connecter",
    answer:
      "1) Cliquez sur « Connexion » puis utilisez votre e-mail / SSO.\n2) Sur l’app privée NEXORA, votre session peut déjà être active : ouvrez « Mon espace ».\n3) Si le problème continue, contactez l’équipe Institut pour vérifier votre compte.",
  },
  {
    id: "roles",
    keywords: ["rôle", "role", "permission", "admin", "responsable", "visiteur", "accès refusé", "403"],
    question: "Pourquoi je n’ai pas accès à une page ?",
    answer:
      "Les accès dépendent de votre rôle :\n• Administrateur Institut : pilotage complet.\n• Responsable de communauté : uniquement sa communauté.\n• Visiteur : portail public, inscriptions et propositions d’activités.\nSi vous pensez devoir être responsable ou admin, contactez l’équipe NEXORA.",
  },
  {
    id: "demo",
    keywords: ["démo", "demo", "fictif", "hackathon", "données", "échantillon"],
    question: "Les données sont-elles réelles ?",
    answer:
      "Par défaut vous êtes en ENVIRONNEMENT DE DÉMONSTRATION : communautés, événements et indicateurs sont fictifs et marqués isDemo. Ils illustrent NEXORA et ne constituent pas un registre officiel de l’Institut français du Togo.",
  },
  {
    id: "events",
    keywords: ["événement", "evenement", "valider", "proposer", "calendrier", "compte rendu"],
    question: "Comment gérer un événement ?",
    answer:
      "1) Responsable : créez une proposition depuis « Mes événements » ou « Proposer une activité ».\n2) L’administrateur valide ou refuse la proposition.\n3) Après réalisation, passez le statut en terminé et renseignez participations / compte rendu.\n4) Les brouillons d’assistance IA doivent être relus et validés avant enregistrement.",
  },
  {
    id: "conventions",
    keywords: ["convention", "contrat", "échéance", "document", "téléchargement", "pdf privé"],
    question: "Où sont les conventions ?",
    answer:
      "Les conventions sont strictement privées (admin). Les responsables ne voient que les documents explicitement partagés. Aucune convention n’apparaît sur le portail public.",
  },
  {
    id: "rodium",
    keywords: ["rodium", "ia", "assistant", "intelligence", "clé", "api", "chat"],
    question: "L’IA ne répond pas",
    answer:
      "1) L’assistant institutionnel est réservé aux administrateurs (et à certaines analyses responsables).\n2) Les fiches d’aide de ce module restent disponibles même si l’assistant avancé est indisponible.\n3) NEXORA n’invente jamais de chiffres : sans service IA, une erreur claire est affichée.",
  },
  {
    id: "exports",
    keywords: ["export", "csv", "pdf", "rapport", "télécharger"],
    question: "Comment exporter un rapport ?",
    answer:
      "Dans « Rapports », générez un rapport institutionnel puis téléchargez le PDF. Les exports CSV (communautés / événements) sont disponibles pour admin et responsable (scopés). Les exports de démo portent le bandeau ENVIRONNEMENT DE DÉMONSTRATION.",
  },
  {
    id: "public",
    keywords: ["public", "portail", "site", "communauté publique", "visiteur"],
    question: "Que voit le public ?",
    answer:
      "Le portail public affiche communautés publiées, événements PUBLIC validés, stats agrégées et chronologies non confidentielles. Les conventions, participants nominatifs et documents privés restent hors ligne publique.",
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);
}

export function matchSupportFaq(question: string, limit = 3): SupportFaqHit[] {
  const tokens = new Set(tokenize(question));
  const scored = SUPPORT_FAQ.map((item) => {
    let score = 0;
    for (const kw of item.keywords) {
      const norm = tokenize(kw)[0] ?? kw;
      if (tokens.has(norm) || question.toLowerCase().includes(kw)) score += 2;
    }
    for (const t of tokenize(item.question)) {
      if (tokens.has(t)) score += 1;
    }
    return {
      id: item.id,
      question: item.question,
      answer: item.answer,
      score,
    };
  })
    .filter((h) => h.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit);
}

export function canUseSupportHelp(user: AuthenticatedUser): boolean {
  // FAQ locale : tout utilisateur authentifié actif.
  return Boolean(user?.id) && user.isActive;
}

/** Appels Rodium (coût) réservés admin / responsable — pas aux visiteurs. */
export function canUseSupportRodium(user: AuthenticatedUser): boolean {
  return isAdmin(user) || isResponsable(user);
}

export async function runSupportHelpChat(params: {
  user: AuthenticatedUser;
  question: string;
  model?: string;
}): Promise<
  RodiumCallResult & {
    analysisId?: string;
    source: "faq" | "rodium" | "faq+rodium";
    faqHits: SupportFaqHit[];
  }
> {
  if (!canUseSupportHelp(params.user)) {
    throw new AuthorizationError(
      403,
      "FORBIDDEN",
      "L’assistant d’aide est réservé aux administrateurs et responsables de communauté.",
    );
  }

  const faqHits = matchSupportFaq(params.question);
  const bestFaq = faqHits[0];

  const allowRodium = canUseSupportRodium(params.user);

  // Réponse FAQ immédiate si correspondance forte (pas besoin d’IA).
  if (bestFaq && bestFaq.score >= 4) {
    return {
      ok: true,
      content: `**${bestFaq.question}**\n\n${bestFaq.answer}`,
      model: "faq-locale",
      requestId: null,
      source: "faq",
      faqHits,
    };
  }

  if (!allowRodium || !isRodiumConfigured()) {
    if (bestFaq) {
      return {
        ok: true,
        content: `**${bestFaq.question}**\n\n${bestFaq.answer}`,
        model: "faq-locale",
        requestId: null,
        source: "faq",
        faqHits,
      };
    }
    if (!allowRodium) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Aucune fiche d’aide trouvée. Reformulez, ou contactez un administrateur pour une assistance avancée.",
      );
    }
    return {
      ok: false,
      status: 503,
      code: "NOT_CONFIGURED",
      message:
        "Aucune fiche d’aide trouvée et l’assistant enrichi n’est pas configuré. Reformulez votre question.",
      requestId: null,
      source: "faq",
      faqHits,
    };
  }

  const roleLabel = params.user.role;
  const faqContext =
    faqHits.length > 0
      ? faqHits
          .map((h) => `Q: ${h.question}\nR: ${h.answer}`)
          .join("\n---\n")
      : "Aucune fiche FAQ fortement pertinente.";

  const result = await callRodiumChat({
    model: params.model,
    messages: [
      { role: "system", content: SUPPORT_HELP_SYSTEM_PROMPT },
      {
        role: "user",
        content: `Rôle utilisateur : ${roleLabel}\nCommunauté liée : ${params.user.communityId ?? "aucune"}\n\nFICHES FAQ CANDIDATES :\n${faqContext}\n\nQUESTION :\n${params.question}`,
      },
    ],
  });

  const prisma = await getPrisma();
  const saved = await prisma.aIAnalysis.create({
    data: {
      type: "CHAT_ASSISTANT",
      modelUsed: result.ok ? result.model : (params.model ?? "unconfigured"),
      promptSummary: `[AIDE] ${params.question}`.slice(0, 300),
      inputContextMeta: {
        channel: "support-help",
        faqHitIds: faqHits.map((h) => h.id),
      } as Prisma.InputJsonValue,
      outputContent: result.ok ? result.content : "",
      periodLabel: null,
      communityId: params.user.communityId,
      status: result.ok ? "COMPLETED" : result.code,
      errorMessage: result.ok ? null : result.message,
      createdById: params.user.id,
    },
  });

  await recordAuditLog({
    user: params.user,
    action: "AI_SUPPORT_HELP",
    entityType: "AIAnalysis",
    entityId: saved.id,
    metadata: { ok: result.ok, faqHits: faqHits.map((h) => h.id) },
  });

  return {
    ...result,
    analysisId: saved.id,
    source: faqHits.length ? "faq+rodium" : "rodium",
    faqHits,
  };
}

export function listSupportFaqQuestions(): Array<{ id: string; question: string }> {
  return SUPPORT_FAQ.map((f) => ({ id: f.id, question: f.question }));
}
