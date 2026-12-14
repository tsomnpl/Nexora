import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import {
  claimSupportTicket,
  getSupportTicketById,
  releaseSupportTicket,
  resolveSupportTicket,
} from "@/lib/support/tickets";

const actionSchema = z.object({
  action: z.enum(["claim", "release", "resolve"]),
  resolutionNote: z.string().max(2000).optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser(request);
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: "Accès réservé." }, { status: 403 });
    }
    const { id } = await context.params;
    const ticket = await getSupportTicketById(id);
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
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: "Accès réservé." }, { status: 403 });
    }
    const { id } = await context.params;
    const parsed = actionSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Action invalide." }, { status: 400 });
    }

    let ticket;
    if (parsed.data.action === "claim") {
      ticket = await claimSupportTicket(id, user);
    } else if (parsed.data.action === "release") {
      ticket = await releaseSupportTicket(id, user);
    } else {
      ticket = await resolveSupportTicket(
        id,
        user,
        parsed.data.resolutionNote ?? "",
      );
    }

    return NextResponse.json({ ok: true, ticket });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 400 },
    );
  }
}
