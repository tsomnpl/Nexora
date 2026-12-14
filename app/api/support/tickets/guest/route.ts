import { NextResponse } from "next/server";
import { z } from "zod";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import {
  addTicketMessage,
  getTicketByGuestProof,
} from "@/lib/support/tickets";

const lookupSchema = z.object({
  reference: z.string().min(8).max(40),
  accessToken: z.string().min(16).max(80),
});

const replySchema = lookupSchema.extend({
  body: z.string().min(1).max(4000),
  attachment: z
    .object({
      name: z.string(),
      mime: z.string(),
      base64: z.string(),
    })
    .optional()
    .nullable(),
});

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "anon";
    checkRateLimit(`support-guest:${ip}`, 20, 60_000);

    const json = await request.json();
    const mode = json.mode === "reply" ? "reply" : "lookup";

    if (mode === "lookup") {
      const parsed = lookupSchema.safeParse(json);
      if (!parsed.success) {
        return NextResponse.json({ error: "Référence ou jeton invalide." }, { status: 400 });
      }
      const ticket = await getTicketByGuestProof(parsed.data);
      if (!ticket) {
        return NextResponse.json({ error: "Ticket introuvable." }, { status: 404 });
      }
      return NextResponse.json({ ticket });
    }

    const parsed = replySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Données invalides." }, { status: 400 });
    }
    const ticket = await getTicketByGuestProof(parsed.data);
    if (!ticket) {
      return NextResponse.json({ error: "Ticket introuvable." }, { status: 404 });
    }
    await addTicketMessage({
      ticketId: ticket.id,
      author: { email: ticket.requesterEmail },
      body: parsed.data.body,
      isInternal: false,
      attachment: parsed.data.attachment,
      asGuest: true,
    });
    const refreshed = await getTicketByGuestProof(parsed.data);
    return NextResponse.json({ ok: true, ticket: refreshed });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 400 },
    );
  }
}
