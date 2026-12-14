import type { SupportEmailNotifyStatus } from "@/generated/prisma/client";
import { getAdminAllowlistEmails } from "@/lib/auth/admin-emails";
import { getPrisma } from "@/lib/db/prisma";

export type AdminMailResult = {
  status: SupportEmailNotifyStatus;
  detail: string;
};

/** Destinataires e-mail : allowlist + admins actifs en base. */
export async function resolveAdminNotifyEmails(): Promise<string[]> {
  const fromAllowlist = getAdminAllowlistEmails();
  const prisma = await getPrisma();
  const admins = await prisma.user.findMany({
    where: { role: "ADMIN_INSTITUT", isActive: true },
    select: { email: true },
  });
  return [
    ...new Set(
      [...fromAllowlist, ...admins.map((a) => a.email.trim().toLowerCase())].filter(
        (e) => e.includes("@"),
      ),
    ),
  ];
}

/**
 * Notifie les e-mails admin d’un nouveau ticket.
 * Si RESEND_API_KEY + NEXORA_MAIL_FROM sont présents → envoi Resend.
 * Sinon → SKIPPED_IN_APP (les admins voient le ticket + notification NEXORA).
 */
export async function notifyAdminsByEmail(params: {
  reference: string;
  subject: string;
  body: string;
  requesterName: string;
  requesterEmail: string;
}): Promise<AdminMailResult> {
  const recipients = await resolveAdminNotifyEmails();
  if (recipients.length === 0) {
    return {
      status: "SKIPPED_IN_APP",
      detail: "Aucun e-mail admin (allowlist / comptes) pour notifier.",
    };
  }

  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const from =
    process.env.NEXORA_MAIL_FROM?.trim() ||
    process.env.RESEND_FROM?.trim() ||
    "";

  if (!apiKey || !from) {
    return {
      status: "SKIPPED_IN_APP",
      detail: `Ticket visible dans /admin/tickets. Destinataires prévus : ${recipients.join(", ")}. Liez RESEND_API_KEY + NEXORA_MAIL_FROM pour l’e-mail.`,
    };
  }

  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    "https://nexora-6251.apps.grok.bot";
  const text = [
    `Nouveau ticket NEXORA ${params.reference}`,
    ``,
    `De : ${params.requesterName} <${params.requesterEmail}>`,
    `Sujet : ${params.subject}`,
    ``,
    params.body,
    ``,
    `Ouvrir : ${appUrl}/admin/tickets?ref=${encodeURIComponent(params.reference)}`,
  ].join("\n");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject: `[NEXORA] ${params.reference} — ${params.subject}`,
        text,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        status: "FAILED",
        detail: `Resend ${res.status}: ${errText.slice(0, 200)}`,
      };
    }
    return {
      status: "SENT",
      detail: `Envoyé à ${recipients.join(", ")}`,
    };
  } catch (error) {
    return {
      status: "FAILED",
      detail: error instanceof Error ? error.message : "Erreur réseau e-mail",
    };
  }
}
