import { randomBytes } from "node:crypto";
import type {
  SupportEmailNotifyStatus,
  SupportTicket,
  SupportTicketStatus,
} from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { createNotification } from "@/lib/notifications/service";
import { recordAuditLog } from "@/lib/audit/logger";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { notifyAdminsByEmail } from "@/lib/support/mail";

function makeTicketReference(): string {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `NEX-${day}-${suffix}`;
}

export type CreateSupportTicketInput = {
  subject: string;
  body: string;
  requesterName: string;
  requesterEmail: string;
  source?: string;
  user?: AuthenticatedUser | null;
};

export async function createSupportTicket(
  input: CreateSupportTicketInput,
): Promise<SupportTicket> {
  const prisma = await getPrisma();
  const subject = input.subject.trim().slice(0, 160);
  const body = input.body.trim().slice(0, 4000);
  const requesterName = input.requesterName.trim().slice(0, 120) || "Visiteur";
  const requesterEmail = input.requesterEmail.trim().toLowerCase().slice(0, 180);

  if (subject.length < 3 || body.length < 10) {
    throw new Error("Sujet ou message trop court.");
  }
  if (!requesterEmail.includes("@")) {
    throw new Error("E-mail de contact invalide.");
  }

  const reference = makeTicketReference();
  const ticket = await prisma.supportTicket.create({
    data: {
      id: `tkt_${randomBytes(8).toString("hex")}`,
      reference,
      subject,
      body,
      requesterName,
      requesterEmail,
      requesterUserId: input.user?.id ?? null,
      source: input.source?.slice(0, 40) ?? "help-fab",
      messages: {
        create: {
          id: `tmsg_${randomBytes(8).toString("hex")}`,
          authorUserId: input.user?.id ?? null,
          authorEmail: requesterEmail,
          body,
          isInternal: false,
        },
      },
    },
  });

  await createNotification({
    targetRole: "ADMIN_INSTITUT",
    category: "SUPPORT_TICKET",
    title: `Ticket ${reference}`,
    message: `${requesterName} : ${subject}`,
    resourceUrl: `/admin/tickets?ref=${encodeURIComponent(reference)}`,
  });

  const mail = await notifyAdminsByEmail({
    reference,
    subject,
    body,
    requesterName,
    requesterEmail,
  });

  const updated = await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      emailNotifyStatus: mail.status,
      emailNotifyDetail: mail.detail,
    },
  });

  await recordAuditLog({
    user: input.user ?? null,
    action: "SUPPORT_TICKET_CREATED",
    entityType: "SupportTicket",
    entityId: ticket.id,
    metadata: {
      reference,
      emailNotifyStatus: mail.status,
      source: input.source ?? "help-fab",
    },
  });

  return updated;
}

export async function listSupportTickets(params?: {
  status?: SupportTicketStatus;
  limit?: number;
}) {
  const prisma = await getPrisma();
  return prisma.supportTicket.findMany({
    where: params?.status ? { status: params.status } : undefined,
    orderBy: { createdAt: "desc" },
    take: params?.limit ?? 100,
    include: {
      claimedBy: { select: { id: true, fullName: true, email: true } },
      requesterUser: { select: { id: true, fullName: true } },
      _count: { select: { messages: true } },
    },
  });
}

export async function getSupportTicketById(id: string) {
  const prisma = await getPrisma();
  return prisma.supportTicket.findUnique({
    where: { id },
    include: {
      claimedBy: { select: { id: true, fullName: true, email: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function claimSupportTicket(
  ticketId: string,
  admin: AuthenticatedUser,
): Promise<SupportTicket> {
  const prisma = await getPrisma();
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new Error("Ticket introuvable.");
  if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
    throw new Error("Ce ticket est déjà clôturé.");
  }
  if (
    ticket.status === "CLAIMED" &&
    ticket.claimedById &&
    ticket.claimedById !== admin.id
  ) {
    const holder = await prisma.user.findUnique({
      where: { id: ticket.claimedById },
      select: { fullName: true, email: true },
    });
    throw new Error(
      `Déjà pris en charge par ${holder?.fullName ?? "un autre admin"} (${holder?.email ?? "—"}).`,
    );
  }

  const updated = await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      status: "CLAIMED",
      claimedById: admin.id,
      claimedAt: ticket.claimedAt ?? new Date(),
    },
  });

  await recordAuditLog({
    user: admin,
    action: "SUPPORT_TICKET_CLAIMED",
    entityType: "SupportTicket",
    entityId: ticketId,
    metadata: { reference: ticket.reference },
  });

  return updated;
}

export async function releaseSupportTicket(
  ticketId: string,
  admin: AuthenticatedUser,
): Promise<SupportTicket> {
  const prisma = await getPrisma();
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new Error("Ticket introuvable.");
  if (ticket.claimedById && ticket.claimedById !== admin.id) {
    throw new Error("Seul l’admin qui a pris le ticket peut le libérer.");
  }

  const updated = await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      status: "OPEN",
      claimedById: null,
      claimedAt: null,
    },
  });

  await recordAuditLog({
    user: admin,
    action: "SUPPORT_TICKET_RELEASED",
    entityType: "SupportTicket",
    entityId: ticketId,
    metadata: { reference: ticket.reference },
  });

  return updated;
}

export async function resolveSupportTicket(
  ticketId: string,
  admin: AuthenticatedUser,
  resolutionNote: string,
): Promise<SupportTicket> {
  const prisma = await getPrisma();
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new Error("Ticket introuvable.");
  if (
    ticket.status === "CLAIMED" &&
    ticket.claimedById &&
    ticket.claimedById !== admin.id
  ) {
    throw new Error("Ce ticket est pris en charge par un autre administrateur.");
  }

  const note = resolutionNote.trim().slice(0, 2000);
  const updated = await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      status: "RESOLVED",
      claimedById: ticket.claimedById ?? admin.id,
      claimedAt: ticket.claimedAt ?? new Date(),
      resolvedAt: new Date(),
      resolutionNote: note || "Problème résolu.",
      messages: {
        create: {
          id: `tmsg_${randomBytes(8).toString("hex")}`,
          authorUserId: admin.id,
          authorEmail: admin.email,
          body: note || "Problème résolu.",
          isInternal: true,
        },
      },
    },
  });

  await recordAuditLog({
    user: admin,
    action: "SUPPORT_TICKET_RESOLVED",
    entityType: "SupportTicket",
    entityId: ticketId,
    metadata: { reference: ticket.reference },
  });

  return updated;
}

export function describeEmailNotify(status: SupportEmailNotifyStatus): string {
  switch (status) {
    case "SENT":
      return "E-mail envoyé aux admins";
    case "SKIPPED_IN_APP":
      return "Notification in-app (pas de serveur e-mail configuré)";
    case "FAILED":
      return "Échec d’envoi e-mail — ticket créé quand même";
    default:
      return "Notification en cours";
  }
}
