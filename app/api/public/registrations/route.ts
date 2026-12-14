import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrisma } from "@/lib/db/prisma";
import { createPublicRegistration } from "@/lib/events/registrations";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import { handleApiError } from "@/lib/permissions/rbac";
import { createNotification } from "@/lib/notifications/service";

const schema = z.object({
  eventId: z.string().trim().min(1),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(190),
  phone: z.string().trim().max(40).optional().nullable(),
  organization: z.string().trim().max(160).optional().nullable(),
  consentAccepted: z.literal(true),
});

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "anonymous";
    checkRateLimit(`public-reg:${ip}`, 12, 60_000);

    const body = schema.parse(await request.json());
    const prisma = await getPrisma();
    const registration = await createPublicRegistration(prisma, body);

    await createNotification({
      targetRole: "ADMIN_INSTITUT",
      category: "EVENT_REGISTRATION",
      title: "Nouvelle inscription publique",
      message: `${registration.fullName} s'est inscrit(e) (code ${registration.confirmationCode}).`,
      resourceUrl: `/admin/registrations`,
    }).catch(() => undefined);

    return NextResponse.json({
      ok: true,
      confirmationCode: registration.confirmationCode,
      registrationId: registration.id,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
