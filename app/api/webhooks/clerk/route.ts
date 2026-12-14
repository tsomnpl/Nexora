import { NextResponse } from "next/server";
import { Webhook } from "svix";
import type { Role } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";

interface ClerkWebhookEvent {
  type: string;
  data: {
    id: string;
    first_name?: string | null;
    last_name?: string | null;
    email_addresses?: { email_address: string; id: string }[];
    primary_email_address_id?: string | null;
    public_metadata?: { role?: string };
  };
}

function resolveRole(raw?: string): Role {
  if (raw === "ADMIN_INSTITUT" || raw === "RESPONSABLE_COMMUNAUTE") {
    return raw;
  }
  return "VISITEUR";
}

export async function POST(request: Request) {
  const secret = process.env.CLERK_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "CLERK_WEBHOOK_SECRET non configuré sur le serveur." },
      { status: 503 },
    );
  }

  const svixId = request.headers.get("svix-id");
  const svixTimestamp = request.headers.get("svix-timestamp");
  const svixSignature = request.headers.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "En-têtes Svix manquants." },
      { status: 400 },
    );
  }

  const body = await request.text();
  let evt: ClerkWebhookEvent;
  try {
    const wh = new Webhook(secret);
    evt = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as unknown as ClerkWebhookEvent;
  } catch {
    return NextResponse.json(
      { error: "Signature webhook Clerk invalide." },
      { status: 401 },
    );
  }

  const prisma = await getPrisma();

  if (evt.type === "user.created" || evt.type === "user.updated") {
    const email =
      evt.data.email_addresses?.find(
        (e) => e.id === evt.data.primary_email_address_id,
      )?.email_address ??
      evt.data.email_addresses?.[0]?.email_address ??
      `${evt.data.id}@users.nexora.local`;
    const fullName =
      [evt.data.first_name, evt.data.last_name].filter(Boolean).join(" ") ||
      email;

    const existing = await prisma.user.findUnique({
      where: { clerkUserId: evt.data.id },
    });

    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: {
          fullName,
          email,
          ...(evt.data.public_metadata?.role
            ? { role: resolveRole(evt.data.public_metadata.role) }
            : {}),
        },
      });
    } else {
      const matchedCommunity = await prisma.community.findFirst({
        where: { responsibleEmail: { equals: email, mode: "insensitive" } },
        select: { id: true },
      });
      const role = evt.data.public_metadata?.role
        ? resolveRole(evt.data.public_metadata.role)
        : matchedCommunity
          ? "RESPONSABLE_COMMUNAUTE"
          : "VISITEUR";

      await prisma.user.create({
        data: {
          clerkUserId: evt.data.id,
          fullName,
          email,
          role,
          communityId:
            role === "RESPONSABLE_COMMUNAUTE"
              ? (matchedCommunity?.id ?? null)
              : null,
          isActive: true,
        },
      });
    }
  } else if (evt.type === "user.deleted") {
    await prisma.user.updateMany({
      where: { clerkUserId: evt.data.id },
      data: { isActive: false },
    });
  }

  return NextResponse.json({ received: true });
}
