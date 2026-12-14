import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { requireAuth, handleApiError } from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { consentSchema } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const prisma = await getPrisma();
    const consents = await prisma.consentRecord.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ consents });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const body = consentSchema.parse(await request.json());
    const prisma = await getPrisma();

    const record = await prisma.consentRecord.create({
      data: {
        userId: user.id,
        consentType: body.consentType,
        policyVersion: body.policyVersion,
        accepted: body.accepted,
        acceptedAt: new Date(),
        revokedAt: body.accepted ? null : new Date(),
      },
    });

    await recordAuditLog({
      user,
      action: body.accepted ? "CONSENT_GRANTED" : "CONSENT_REVOKED",
      entityType: "ConsentRecord",
      entityId: record.id,
      metadata: {
        consentType: body.consentType,
        policyVersion: body.policyVersion,
      },
    });

    return NextResponse.json({ consent: record }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
