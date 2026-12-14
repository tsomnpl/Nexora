import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import {
  createSupportTicket,
  listSupportTickets,
} from "@/lib/support/tickets";

const createSchema = z.object({
  subject: z.string().min(3).max(160),
  body: z.string().min(10).max(4000),
  requesterName: z.string().min(1).max(120).optional(),
  requesterEmail: z.string().email().max(180).optional(),
  source: z.string().max(40).optional(),
});

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser(request);
    if (!user || !isAdmin(user)) {
      return NextResponse.json({ error: "Accès réservé aux administrateurs." }, { status: 403 });
    }
    const url = new URL(request.url);
    const status = url.searchParams.get("status") as
      | "OPEN"
      | "CLAIMED"
      | "RESOLVED"
      | "CLOSED"
      | null;
    const tickets = await listSupportTickets({
      status: status ?? undefined,
    });
    return NextResponse.json({ tickets });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "anon";
    checkRateLimit(`support-ticket:${ip}`, 8, 60_000);

    const user = await getCurrentUser(request);
    const json = await request.json();
    const parsed = createSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides. Vérifiez le sujet, le message et l’e-mail." },
        { status: 400 },
      );
    }

    const requesterEmail =
      parsed.data.requesterEmail?.trim() || user?.email || "";
    const requesterName =
      parsed.data.requesterName?.trim() || user?.fullName || "Visiteur";

    if (!requesterEmail.includes("@")) {
      return NextResponse.json(
        { error: "Indiquez un e-mail de contact pour le suivi." },
        { status: 400 },
      );
    }

    const ticket = await createSupportTicket({
      subject: parsed.data.subject,
      body: parsed.data.body,
      requesterName,
      requesterEmail,
      source: parsed.data.source,
      user,
    });

    return NextResponse.json({
      ok: true,
      ticket: {
        id: ticket.id,
        reference: ticket.reference,
        status: ticket.status,
        emailNotifyStatus: ticket.emailNotifyStatus,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur création ticket" },
      { status: 400 },
    );
  }
}
