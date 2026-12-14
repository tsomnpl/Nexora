import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import {
  addTicketMessage,
  changeSupportTicketStatus,
  claimSupportTicket,
  getSupportTicketById,
  getTicketForOwner,
  reassignSupportTicket,
  releaseSupportTicket,
  resolveSupportTicket,
} from "@/lib/support/tickets";

const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("claim") }),
  z.object({ action: z.literal("release") }),
  z.object({
    action: z.literal("resolve"),
    resolutionNote: z.string().max(2000).optional(),
  }),
  z.object({
    action: z.literal("status"),
    status: z.enum([
      "OPEN",
      "IN_PROGRESS",
      "WAITING_USER",
      "RESOLVED",
      "CLOSED",
    ]),
    note: z.string().max(2000).optional(),
  }),
  z.object({
    action: z.literal("reassign"),
    toAdminId: z.string().min(1),
    note: z.string().max(500).optional(),
  }),
  z.object({
    action: z.literal("message"),
    body: z.string().min(1).max(4000),
    isInternal: z.boolean().optional(),
    attachment: z
      .object({
        name: z.string(),
        mime: z.string(),
        base64: z.string(),
      })
      .optional()
      .nullable(),
  }),
]);

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    }
    const { id } = await context.params;

    if (isAdmin(user)) {
      const ticket = await getSupportTicketById(id, { includeInternal: true });
      if (!ticket) {
        return NextResponse.json({ error: "Introuvable." }, { status: 404 });
      }
      return NextResponse.json({ ticket });
    }

    const ticket = await getTicketForOwner(id, user);
    if (!ticket) {
      return NextResponse.json({ error: "Introuvable." }, { status: 404 });
    }
    return NextResponse.json({ ticket });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    }
    const { id } = await context.params;
    const parsed = actionSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Action invalide." }, { status: 400 });
    }

    const action = parsed.data.action;

    // Propriétaire : réponse publique uniquement
    if (action === "message" && !isAdmin(user)) {
      const owned = await getTicketForOwner(id, user);
      if (!owned) {
        return NextResponse.json({ error: "Introuvable." }, { status: 404 });
      }
      if (parsed.data.isInternal) {
        return NextResponse.json(
          { error: "Notes internes réservées aux administrateurs." },
          { status: 403 },
        );
      }
      await addTicketMessage({
        ticketId: id,
        author: user,
        body: parsed.data.body,
        isInternal: false,
        attachment: parsed.data.attachment,
      });
      const ticket = await getTicketForOwner(id, user);
      return NextResponse.json({ ok: true, ticket });
    }

    if (!isAdmin(user)) {
      return NextResponse.json({ error: "Accès réservé." }, { status: 403 });
    }

    let ticket;
    if (action === "claim") {
      ticket = await claimSupportTicket(id, user);
    } else if (action === "release") {
      ticket = await releaseSupportTicket(id, user);
    } else if (action === "resolve") {
      ticket = await resolveSupportTicket(
        id,
        user,
        parsed.data.resolutionNote ?? "",
      );
    } else if (action === "status") {
      ticket = await changeSupportTicketStatus(
        id,
        user,
        parsed.data.status,
        parsed.data.note,
      );
    } else if (action === "reassign") {
      ticket = await reassignSupportTicket(
        id,
        user,
        parsed.data.toAdminId,
        parsed.data.note,
      );
    } else {
      await addTicketMessage({
        ticketId: id,
        author: user,
        body: parsed.data.body,
        isInternal: Boolean(parsed.data.isInternal),
        attachment: parsed.data.attachment,
      });
      ticket = await getSupportTicketById(id, { includeInternal: true });
    }

    return NextResponse.json({ ok: true, ticket });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 400 },
    );
  }
}
