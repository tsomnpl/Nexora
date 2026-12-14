import { createHash, randomBytes } from "node:crypto";
import type {
  SupportTicket,
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  createNotification,
  notifyAuthorizedAdmins,
} from "@/lib/notifications/service";
import { recordAuditLog } from "@/lib/audit/logger";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { categoryLabel } from "@/lib/support/categories";

const MAX_ATTACHMENT_BYTES = 1_500_000;

function makeTicketReference(): string {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `NEX-${day}-${suffix}`;
}

function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function newId(prefix: string): string {
  return `${prefix}_${randomBytes(8).toString("hex")}`;
}

export type TicketAttachmentInput = {
  name: string;
  mime: string;
  base64: string;
};

function parseAttachment(input?: TicketAttachmentInput | null): {
  attachmentName: string;
  attachmentMime: string;
  attachmentData: Uint8Array;
} | null {
  if (!input?.base64 || !input.mime || !input.name) return null;
  const mime = input.mime.trim().toLowerCase();
  if (!mime.startsWith("image/")) {
    throw new Error("La pièce jointe doit être une image.");
  }
  const raw = input.base64.includes(",")
    ? input.base64.split(",").pop()!
    : input.base64;
  const buf = Buffer.from(raw, "base64");
  if (buf.length === 0) return null;
  if (buf.length > MAX_ATTACHMENT_BYTES) {
    throw new Error("Capture trop volumineuse (max. ~1,5 Mo).");
  }
  return {
    attachmentName: input.name.trim().slice(0, 120),
    attachmentMime: mime.slice(0, 80),
    attachmentData: new Uint8Array(buf),
  };
}

export type CreateSupportTicketInput = {
  subject: string;
  body: string;
  category?: SupportTicketCategory;
  priority?: SupportTicketPriority;
  requesterName: string;
  requesterEmail: string;
  source?: string;
  user?: AuthenticatedUser | null;
  attachment?: TicketAttachmentInput | null;
};

export type CreatedTicketResult = {
  ticket: SupportTicket;
  accessToken: string | null;
};

async function recordStatusChange(params: {
  ticketId: string;
  fromStatus: SupportTicketStatus | null;
  toStatus: SupportTicketStatus;
  actorUserId?: string | null;
  note?: string | null;
}) {
  const prisma = await getPrisma();
  await prisma.supportTicketStatusHistory.create({
    data: {
      id: newId("tsh"),
      ticketId: params.ticketId,
      fromStatus: params.fromStatus ?? undefined,
      toStatus: params.toStatus,
      actorUserId: params.actorUserId ?? null,
      note: params.note ?? null,
    },
  });
}

async function recordAssignment(params: {
  ticketId: string;
  fromAdminId?: string | null;
  toAdminId?: string | null;
  actorUserId?: string | null;
  note?: string | null;
}) {
  const prisma = await getPrisma();
  await prisma.supportTicketAssignmentHistory.create({
    data: {
      id: newId("tah"),
      ticketId: params.ticketId,
      fromAdminId: params.fromAdminId ?? null,
      toAdminId: params.toAdminId ?? null,
      actorUserId: params.actorUserId ?? null,
      note: params.note ?? null,
    },
  });
}

export async function createSupportTicket(
  input: CreateSupportTicketInput,
): Promise<CreatedTicketResult> {
  const prisma = await getPrisma();
  const subject = input.subject.trim().slice(0, 160);
  const body = input.body.trim().slice(0, 4000);
  const requesterName = input.requesterName.trim().slice(0, 120) || "Visiteur";
  const requesterEmail = input.requesterEmail.trim().toLowerCase().slice(0, 180);
  const category = input.category ?? "OTHER";
  const priority = input.priority ?? "NORMAL";
  const attachment = parseAttachment(input.attachment);

  if (subject.length < 3 || body.length < 10) {
    throw new Error("Sujet ou message trop court.");
  }
  if (!requesterEmail.includes("@")) {
    throw new Error("E-mail de contact invalide.");
  }

  const reference = makeTicketReference();
  const accessToken = randomBytes(24).toString("base64url");
  const ticketId = newId("tkt");
  const now = new Date();

  const ticket = await prisma.supportTicket.create({
    data: {
      id: ticketId,
      reference,
      subject,
      body,
      category,
      priority,
      requesterName,
      requesterEmail,
      requesterUserId: input.user?.id ?? null,
      accessTokenHash: hashAccessToken(accessToken),
      source: input.source?.slice(0, 40) ?? "help-fab",
      lastActivityAt: now,
      messages: {
        create: {
          id: newId("tmsg"),
          authorUserId: input.user?.id ?? null,
          authorEmail: requesterEmail,
          body,
          isInternal: false,
          attachmentName: attachment?.attachmentName ?? null,
          attachmentMime: attachment?.attachmentMime ?? null,
          attachmentData: attachment
            ? Buffer.from(attachment.attachmentData)
            : null,
        },
      },
      statusHistory: {
        create: {
          id: newId("tsh"),
          toStatus: "OPEN",
          actorUserId: input.user?.id ?? null,
          note: "Création du ticket",
        },
      },
    },
  });

  await notifyAuthorizedAdmins({
    category: "SUPPORT_TICKET",
    title: `Nouveau ticket ${reference}`,
    message: `${requesterName} — ${categoryLabel(category)} : ${subject}`,
    resourceUrl: `/admin/tickets?ref=${encodeURIComponent(reference)}`,
  });

  if (input.user?.id) {
    await createNotification({
      userId: input.user.id,
      category: "SUPPORT_TICKET",
      title: `Ticket créé ${reference}`,
      message: `Votre demande « ${subject} » a été enregistrée.`,
      resourceUrl: `/mes-tickets?ref=${encodeURIComponent(reference)}`,
    });
  }

  await recordAuditLog({
    user: input.user ?? null,
    action: "SUPPORT_TICKET_CREATED",
    entityType: "SupportTicket",
    entityId: ticket.id,
    metadata: {
      reference,
      category,
      source: input.source ?? "help-fab",
      notify: "internal",
    },
  });

  return { ticket, accessToken };
}

export async function listSupportTickets(params?: {
  status?: SupportTicketStatus;
  category?: SupportTicketCategory;
  q?: string;
  page?: number;
  pageSize?: number;
}) {
  const prisma = await getPrisma();
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(5, params?.pageSize ?? 20));
  const q = params?.q?.trim();

  const where = {
    ...(params?.status ? { status: params.status } : {}),
    ...(params?.category ? { category: params.category } : {}),
    ...(q
      ? {
          OR: [
            { reference: { contains: q, mode: "insensitive" as const } },
            { subject: { contains: q, mode: "insensitive" as const } },
            { requesterName: { contains: q, mode: "insensitive" as const } },
            { requesterEmail: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, tickets] = await Promise.all([
    prisma.supportTicket.count({ where }),
    prisma.supportTicket.findMany({
      where,
      orderBy: [{ lastActivityAt: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        claimedBy: { select: { id: true, fullName: true, email: true } },
        requesterUser: { select: { id: true, fullName: true } },
        _count: { select: { messages: true } },
      },
    }),
  ]);

  return { tickets, total, page, pageSize };
}

export async function getSupportTicketById(
  id: string,
  opts?: { includeInternal?: boolean },
) {
  const prisma = await getPrisma();
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: {
      claimedBy: { select: { id: true, fullName: true, email: true } },
      messages: {
        where: opts?.includeInternal === false ? { isInternal: false } : undefined,
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          authorEmail: true,
          authorUserId: true,
          body: true,
          isInternal: true,
          attachmentName: true,
          attachmentMime: true,
          createdAt: true,
          // Never return raw bytes in list payloads
        },
      },
      assignmentHistory: {
        orderBy: { createdAt: "asc" },
        include: {
          fromAdmin: { select: { fullName: true, email: true } },
          toAdmin: { select: { fullName: true, email: true } },
          actorUser: { select: { fullName: true } },
        },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        include: { actorUser: { select: { fullName: true } } },
      },
    },
  });
  return ticket;
}

export async function listMyTickets(user: AuthenticatedUser) {
  const prisma = await getPrisma();
  return prisma.supportTicket.findMany({
    where: {
      OR: [{ requesterUserId: user.id }, { requesterEmail: user.email }],
    },
    orderBy: { lastActivityAt: "desc" },
    include: {
      claimedBy: { select: { fullName: true } },
      _count: { select: { messages: true } },
    },
  });
}

export async function getTicketForOwner(
  ticketId: string,
  user: AuthenticatedUser,
) {
  const ticket = await getSupportTicketById(ticketId, { includeInternal: false });
  if (!ticket) return null;
  const owns =
    ticket.requesterUserId === user.id ||
    ticket.requesterEmail.toLowerCase() === user.email.toLowerCase();
  if (!owns) return null;
  return ticket;
}

export async function getTicketByGuestProof(params: {
  reference: string;
  accessToken: string;
}) {
  const prisma = await getPrisma();
  const ticket = await prisma.supportTicket.findUnique({
    where: { reference: params.reference.trim().toUpperCase() },
  });
  if (!ticket?.accessTokenHash) return null;
  if (ticket.accessTokenHash !== hashAccessToken(params.accessToken)) {
    return null;
  }
  return getSupportTicketById(ticket.id, { includeInternal: false });
}

/**
 * Attribution exclusive atomique : un seul admin obtient le claim initial.
 */
export async function claimSupportTicket(
  ticketId: string,
  admin: AuthenticatedUser,
): Promise<SupportTicket> {
  const prisma = await getPrisma();

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.$executeRaw`
      UPDATE "SupportTicket"
      SET
        "status" = 'IN_PROGRESS',
        "claimedById" = ${admin.id},
        "claimedAt" = COALESCE("claimedAt", NOW()),
        "lastActivityAt" = NOW(),
        "updatedAt" = NOW()
      WHERE "id" = ${ticketId}
        AND "claimedById" IS NULL
        AND "status" IN ('OPEN'::"SupportTicketStatus")
    `;

    if (Number(updated) === 0) {
      const current = await tx.supportTicket.findUnique({
        where: { id: ticketId },
        include: {
          claimedBy: { select: { fullName: true, email: true } },
        },
      });
      if (!current) throw new Error("Ticket introuvable.");
      if (current.status === "RESOLVED" || current.status === "CLOSED") {
        throw new Error("Ce ticket est déjà clôturé.");
      }
      if (current.claimedById === admin.id) {
        return current;
      }
      if (current.claimedById) {
        throw new Error(
          `Déjà pris en charge par ${current.claimedBy?.fullName ?? "un autre admin"} (${current.claimedBy?.email ?? "—"}).`,
        );
      }
      throw new Error("Impossible de prendre en charge ce ticket.");
    }

    return tx.supportTicket.findUniqueOrThrow({ where: { id: ticketId } });
  });

  await recordAssignment({
    ticketId,
    fromAdminId: null,
    toAdminId: admin.id,
    actorUserId: admin.id,
    note: "Prise en charge initiale",
  });
  await recordStatusChange({
    ticketId,
    fromStatus: "OPEN",
    toStatus: "IN_PROGRESS",
    actorUserId: admin.id,
  });

  await notifyAuthorizedAdmins({
    category: "SUPPORT_TICKET",
    title: `Ticket ${result.reference} pris en charge`,
    message: `${admin.fullName} a pris en charge « ${result.subject} ».`,
    resourceUrl: `/admin/tickets?ref=${encodeURIComponent(result.reference)}`,
    excludeUserId: admin.id,
  });

  if (result.requesterUserId) {
    await createNotification({
      userId: result.requesterUserId,
      category: "SUPPORT_TICKET",
      title: `Ticket ${result.reference} en cours`,
      message: `Un administrateur traite votre demande.`,
      resourceUrl: `/mes-tickets?ref=${encodeURIComponent(result.reference)}`,
    });
  }

  await recordAuditLog({
    user: admin,
    action: "SUPPORT_TICKET_CLAIMED",
    entityType: "SupportTicket",
    entityId: ticketId,
    metadata: { reference: result.reference },
  });

  return result;
}

export async function reassignSupportTicket(
  ticketId: string,
  admin: AuthenticatedUser,
  toAdminId: string,
  note?: string,
): Promise<SupportTicket> {
  const prisma = await getPrisma();
  const target = await prisma.user.findFirst({
    where: { id: toAdminId, role: "ADMIN_INSTITUT", isActive: true },
  });
  if (!target) throw new Error("Administrateur cible introuvable.");

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new Error("Ticket introuvable.");
  if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
    throw new Error("Ticket clôturé.");
  }

  const fromAdminId = ticket.claimedById;
  const updated = await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      claimedById: toAdminId,
      claimedAt: ticket.claimedAt ?? new Date(),
      status:
        ticket.status === "OPEN" || ticket.status === "CLAIMED"
          ? "IN_PROGRESS"
          : ticket.status,
      lastActivityAt: new Date(),
    },
  });

  await recordAssignment({
    ticketId,
    fromAdminId,
    toAdminId,
    actorUserId: admin.id,
    note: note?.trim() || "Réattribution",
  });

  await createNotification({
    userId: toAdminId,
    category: "SUPPORT_TICKET",
    title: `Ticket ${ticket.reference} réattribué`,
    message: `${admin.fullName} vous a assigné « ${ticket.subject} ».`,
    resourceUrl: `/admin/tickets?ref=${encodeURIComponent(ticket.reference)}`,
  });

  await notifyAuthorizedAdmins({
    category: "SUPPORT_TICKET",
    title: `Réattribution ${ticket.reference}`,
    message: `${admin.fullName} → ${target.fullName}`,
    resourceUrl: `/admin/tickets?ref=${encodeURIComponent(ticket.reference)}`,
    excludeUserId: admin.id,
  });

  await recordAuditLog({
    user: admin,
    action: "SUPPORT_TICKET_REASSIGNED",
    entityType: "SupportTicket",
    entityId: ticketId,
    metadata: { reference: ticket.reference, toAdminId },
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
    throw new Error("Seul l’admin assigné peut libérer ce ticket.");
  }

  const updated = await prisma.supportTicket.update({
    where: { id: ticketId },
    data: {
      status: "OPEN",
      claimedById: null,
      claimedAt: null,
      lastActivityAt: new Date(),
    },
  });

  await recordAssignment({
    ticketId,
    fromAdminId: admin.id,
    toAdminId: null,
    actorUserId: admin.id,
    note: "Libération",
  });
  await recordStatusChange({
    ticketId,
    fromStatus: ticket.status,
    toStatus: "OPEN",
    actorUserId: admin.id,
    note: "Libération",
  });

  await notifyAuthorizedAdmins({
    category: "SUPPORT_TICKET",
    title: `Ticket ${ticket.reference} libéré`,
    message: `${admin.fullName} a remis le ticket en file.`,
    resourceUrl: `/admin/tickets?ref=${encodeURIComponent(ticket.reference)}`,
    excludeUserId: admin.id,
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

export async function changeSupportTicketStatus(
  ticketId: string,
  admin: AuthenticatedUser,
  toStatus: SupportTicketStatus,
  note?: string,
): Promise<SupportTicket> {
  if (toStatus === "CLAIMED") {
    toStatus = "IN_PROGRESS";
  }
  const allowed: SupportTicketStatus[] = [
    "OPEN",
    "IN_PROGRESS",
    "WAITING_USER",
    "RESOLVED",
    "CLOSED",
  ];
  if (!allowed.includes(toStatus)) {
    throw new Error("Statut invalide.");
  }

  const prisma = await getPrisma();
  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) throw new Error("Ticket introuvable.");

  if (
    ticket.claimedById &&
    ticket.claimedById !== admin.id &&
    toStatus !== "OPEN"
  ) {
    // Autre admin peut réattribuer via reassign ; changements de statut = assigné ou libre
    if (ticket.status === "IN_PROGRESS" || ticket.status === "WAITING_USER") {
      throw new Error("Ce ticket est pris en charge par un autre administrateur.");
    }
  }

  const data: Record<string, unknown> = {
    status: toStatus,
    lastActivityAt: new Date(),
  };
  if (toStatus === "IN_PROGRESS" && !ticket.claimedById) {
    data.claimedById = admin.id;
    data.claimedAt = new Date();
  }
  if (toStatus === "RESOLVED") {
    data.resolvedAt = new Date();
    data.resolutionNote = note?.trim() || ticket.resolutionNote || "Problème résolu.";
    data.claimedById = ticket.claimedById ?? admin.id;
  }
  if (toStatus === "CLOSED") {
    data.closedAt = new Date();
  }
  if (toStatus === "OPEN") {
    data.claimedById = null;
    data.claimedAt = null;
  }

  const updated = await prisma.supportTicket.update({
    where: { id: ticketId },
    data,
  });

  await recordStatusChange({
    ticketId,
    fromStatus: ticket.status,
    toStatus,
    actorUserId: admin.id,
    note: note?.trim() || null,
  });

  if (toStatus === "WAITING_USER" && ticket.requesterUserId) {
    await createNotification({
      userId: ticket.requesterUserId,
      category: "SUPPORT_TICKET",
      title: `Informations demandées — ${ticket.reference}`,
      message: note?.trim() || "Merci de préciser votre demande.",
      resourceUrl: `/mes-tickets?ref=${encodeURIComponent(ticket.reference)}`,
    });
  }

  if (toStatus === "RESOLVED" || toStatus === "CLOSED") {
    if (ticket.requesterUserId) {
      await createNotification({
        userId: ticket.requesterUserId,
        category: "SUPPORT_TICKET",
        title:
          toStatus === "RESOLVED"
            ? `Ticket ${ticket.reference} résolu`
            : `Ticket ${ticket.reference} fermé`,
        message:
          note?.trim() ||
          (toStatus === "RESOLVED"
            ? "Votre problème a été marqué comme résolu."
            : "Votre ticket a été fermé."),
        resourceUrl: `/mes-tickets?ref=${encodeURIComponent(ticket.reference)}`,
      });
    }
    await notifyAuthorizedAdmins({
      category: "SUPPORT_TICKET",
      title: `Ticket ${ticket.reference} — ${toStatus === "RESOLVED" ? "résolu" : "fermé"}`,
      message: `${admin.fullName} : ${ticket.subject}`,
      resourceUrl: `/admin/tickets?ref=${encodeURIComponent(ticket.reference)}`,
      excludeUserId: admin.id,
    });
  }

  await recordAuditLog({
    user: admin,
    action: "SUPPORT_TICKET_STATUS",
    entityType: "SupportTicket",
    entityId: ticketId,
    metadata: { reference: ticket.reference, toStatus },
  });

  return updated;
}

export async function resolveSupportTicket(
  ticketId: string,
  admin: AuthenticatedUser,
  resolutionNote: string,
): Promise<SupportTicket> {
  const note = resolutionNote.trim().slice(0, 2000) || "Problème résolu.";
  const prisma = await getPrisma();
  await prisma.supportTicketMessage.create({
    data: {
      id: newId("tmsg"),
      ticketId,
      authorUserId: admin.id,
      authorEmail: admin.email,
      body: note,
      isInternal: false,
    },
  });
  return changeSupportTicketStatus(ticketId, admin, "RESOLVED", note);
}

export async function addTicketMessage(params: {
  ticketId: string;
  author: AuthenticatedUser | { email: string; id?: string; fullName?: string };
  body: string;
  isInternal: boolean;
  attachment?: TicketAttachmentInput | null;
  asGuest?: boolean;
}): Promise<void> {
  const body = params.body.trim().slice(0, 4000);
  if (body.length < 1) throw new Error("Message vide.");
  if (params.isInternal && params.asGuest) {
    throw new Error("Les notes internes sont réservées aux administrateurs.");
  }

  const attachment = parseAttachment(params.attachment);
  const prisma = await getPrisma();
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: params.ticketId },
  });
  if (!ticket) throw new Error("Ticket introuvable.");

  await prisma.supportTicketMessage.create({
    data: {
      id: newId("tmsg"),
      ticketId: params.ticketId,
      authorUserId: params.author.id ?? null,
      authorEmail: params.author.email,
      body,
      isInternal: params.isInternal,
      attachmentName: attachment?.attachmentName ?? null,
      attachmentMime: attachment?.attachmentMime ?? null,
      attachmentData: attachment
        ? Buffer.from(attachment.attachmentData)
        : null,
    },
  });

  await prisma.supportTicket.update({
    where: { id: params.ticketId },
    data: { lastActivityAt: new Date() },
  });

  if (params.isInternal) {
    await notifyAuthorizedAdmins({
      category: "SUPPORT_TICKET",
      title: `Note interne — ${ticket.reference}`,
      message: body.slice(0, 120),
      resourceUrl: `/admin/tickets?ref=${encodeURIComponent(ticket.reference)}`,
      excludeUserId: params.author.id,
    });
  } else if (params.asGuest || ticket.requesterUserId === params.author.id) {
    // Réponse du propriétaire → notifie l'admin assigné (+ autres admins si non assigné)
    if (ticket.claimedById) {
      await createNotification({
        userId: ticket.claimedById,
        category: "SUPPORT_TICKET",
        title: `Réponse utilisateur — ${ticket.reference}`,
        message: body.slice(0, 160),
        resourceUrl: `/admin/tickets?ref=${encodeURIComponent(ticket.reference)}`,
      });
    } else {
      await notifyAuthorizedAdmins({
        category: "SUPPORT_TICKET",
        title: `Réponse — ${ticket.reference}`,
        message: body.slice(0, 160),
        resourceUrl: `/admin/tickets?ref=${encodeURIComponent(ticket.reference)}`,
      });
    }
  } else {
    // Réponse publique admin → propriétaire
    if (ticket.requesterUserId) {
      await createNotification({
        userId: ticket.requesterUserId,
        category: "SUPPORT_TICKET",
        title: `Réponse support — ${ticket.reference}`,
        message: body.slice(0, 160),
        resourceUrl: `/mes-tickets?ref=${encodeURIComponent(ticket.reference)}`,
      });
    }
  }

  await recordAuditLog({
    user:
      "role" in params.author
        ? (params.author as AuthenticatedUser)
        : null,
    action: params.isInternal ? "SUPPORT_TICKET_NOTE" : "SUPPORT_TICKET_REPLY",
    entityType: "SupportTicket",
    entityId: params.ticketId,
    metadata: { reference: ticket.reference },
  });
}
