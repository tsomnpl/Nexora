import { randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { AuthorizationError } from "@/lib/permissions/rbac";

export function makeConfirmationCode(): string {
  return `NX-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export async function assertEventOpenForRegistration(
  prisma: PrismaClient,
  eventId: string,
) {
  const event = await prisma.event.findFirst({
    where: {
      id: eventId,
      visibility: "PUBLIC",
      status: { in: ["APPROVED", "COMPLETED"] },
      community: { isPublic: true, status: { not: "ARCHIVED" } },
    },
    select: {
      id: true,
      title: true,
      capacity: true,
      registrationDeadline: true,
      startDate: true,
      status: true,
      externalRegistrationUrl: true,
      _count: {
        select: {
          registrations: { where: { status: { in: ["CONFIRMED", "ATTENDED", "WAITLIST"] } } },
        },
      },
    },
  });

  if (!event) {
    throw new AuthorizationError(
      404,
      "EVENT_NOT_FOUND",
      "Événement introuvable ou non publié.",
    );
  }

  // Autoriser jusqu'à ~6 h après le début ; bloquer ensuite ou si terminé.
  if (
    event.status === "COMPLETED" ||
    event.startDate.getTime() < Date.now() - 6 * 3600_000
  ) {
    throw new AuthorizationError(
      400,
      "REGISTRATION_CLOSED",
      "Les inscriptions sont closes pour cet événement (passé ou terminé).",
    );
  }

  if (
    event.registrationDeadline &&
    event.registrationDeadline.getTime() < Date.now()
  ) {
    throw new AuthorizationError(
      400,
      "REGISTRATION_CLOSED",
      "La date limite d'inscription est dépassée.",
    );
  }

  if (event.capacity != null && event._count.registrations >= event.capacity) {
    throw new AuthorizationError(
      409,
      "EVENT_FULL",
      "La capacité d'accueil de cet événement est atteinte.",
    );
  }

  return event;
}

export async function createPublicRegistration(
  prisma: PrismaClient,
  input: {
    eventId: string;
    fullName: string;
    email: string;
    phone?: string | null;
    organization?: string | null;
    consentAccepted: boolean;
  },
) {
  if (!input.consentAccepted) {
    throw new AuthorizationError(
      400,
      "CONSENT_REQUIRED",
      "Le consentement au traitement des données est obligatoire.",
    );
  }

  const event = await assertEventOpenForRegistration(prisma, input.eventId);
  const email = input.email.trim().toLowerCase();

  const existing = await prisma.eventRegistration.findUnique({
    where: {
      eventId_email: { eventId: event.id, email },
    },
  });
  if (existing && existing.status !== "CANCELLED") {
    throw new AuthorizationError(
      409,
      "ALREADY_REGISTERED",
      "Une inscription avec cet e-mail existe déjà pour cet événement.",
    );
  }

  if (existing?.status === "CANCELLED") {
    return prisma.eventRegistration.update({
      where: { id: existing.id },
      data: {
        fullName: input.fullName.trim(),
        phone: input.phone?.trim() || null,
        organization: input.organization?.trim() || null,
        consentAccepted: true,
        status: "CONFIRMED",
        cancelledAt: null,
        confirmationCode: makeConfirmationCode(),
      },
    });
  }

  return prisma.eventRegistration.create({
    data: {
      eventId: event.id,
      confirmationCode: makeConfirmationCode(),
      fullName: input.fullName.trim(),
      email,
      phone: input.phone?.trim() || null,
      organization: input.organization?.trim() || null,
      consentAccepted: true,
      status: "CONFIRMED",
    },
  });
}
