import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import {
  createSupportTicket,
  listSupportTickets,
} from "@/lib/support/tickets";
import { TICKET_CATEGORIES } from "@/lib/support/categories";

const attachmentSchema = z
  .object({
    name: z.string().min(1).max(120),
    mime: z.string().min(3).max(80),
    base64: z.string().min(1).max(2_800_000),
  })
  .optional()
  .nullable();

const createSchema = z.object({
  subject: z.string().min(3).max(160),
  body: z.string().min(10).max(4000),
  category: z
    .enum([
      "ACCOUNT",
      "LOGIN",
      "COMMUNITY",
      "EVENT",
      "REGISTRATION",
      "TECHNICAL",
      "OTHER",
    ])
    .optional(),
  priority: z.enum(["LOW", "NORMAL", "HIGH"]).optional(),
  requesterName: z.string().min(1).max(120).optional(),
  requesterEmail: z.string().email().max(180).optional(),
  source: z.string().max(40).optional(),
  attachment: attachmentSchema,
});

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser(request);
    if (!user || !isAdmin(user)) {
      return NextResponse.json(
        { error: "Accès réservé aux administrateurs." },
        { status: 403 },
      );
    }
    const url = new URL(request.url);
    const status = url.searchParams.get("status") as
      | "OPEN"
      | "IN_PROGRESS"
      | "WAITING_USER"
      | "RESOLVED"
      | "CLOSED"
      | null;
    const category = url.searchParams.get("category") as
      | (typeof TICKET_CATEGORIES)[number]["value"]
      | null;
    const q = url.searchParams.get("q") ?? undefined;
    const page = Number(url.searchParams.get("page") ?? "1");
    const result = await listSupportTickets({
      status: status ?? undefined,
      category: category ?? undefined,
      q,
      page: Number.isFinite(page) ? page : 1,
    });
    return NextResponse.json(result);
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
    // Rate-limit anti-abus (invités + connectés)
    checkRateLimit(`support-ticket:${ip}`, 8, 60_000);

    const user = await getCurrentUser(request);
    const json = await request.json();
    const parsed = createSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            "Données invalides. Vérifiez le sujet, la catégorie, le message et l’e-mail.",
        },
        { status: 400 },
      );
    }

    const requesterEmail =
      user?.email || parsed.data.requesterEmail?.trim() || "";
    const requesterName =
      user?.fullName || parsed.data.requesterName?.trim() || "Visiteur";

    if (!requesterEmail.includes("@")) {
      return NextResponse.json(
        { error: "Indiquez un e-mail de contact pour le suivi." },
        { status: 400 },
      );
    }

    if (user) {
      checkRateLimit(`support-ticket-user:${user.id}`, 10, 60_000);
    } else {
      checkRateLimit(`support-ticket-email:${requesterEmail}`, 5, 60_000);
    }

    const { ticket, accessToken } = await createSupportTicket({
      subject: parsed.data.subject,
      body: parsed.data.body,
      category: parsed.data.category,
      priority: parsed.data.priority,
      requesterName,
      requesterEmail,
      source: parsed.data.source,
      user,
      attachment: parsed.data.attachment,
    });

    return NextResponse.json({
      ok: true,
      ticket: {
        id: ticket.id,
        reference: ticket.reference,
        status: ticket.status,
        category: ticket.category,
      },
      // Token de suivi invité — une seule fois, ne jamais logger
      accessToken: user ? null : accessToken,
      trackPath: user
        ? `/mes-tickets?ref=${encodeURIComponent(ticket.reference)}`
        : `/support/suivi?ref=${encodeURIComponent(ticket.reference)}&token=${encodeURIComponent(accessToken!)}`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Erreur création ticket",
      },
      { status: 400 },
    );
  }
}
