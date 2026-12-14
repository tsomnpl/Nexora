import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  isResponsable,
  canManageConvention,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { createConventionSchema } from "@/lib/validations/schemas";
import { computeConventionExpiry } from "@/lib/conventions/alerts";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    if (!isAdmin(user) && !isResponsable(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Les conventions sont strictement confidentielles et inaccessibles aux visiteurs publics.",
      );
    }

    const prisma = await getPrisma();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status")?.trim() ?? "";
    const communityId = searchParams.get("communityId")?.trim() ?? "";

    const where: Prisma.ConventionWhereInput = isAdmin(user)
      ? {
          ...(communityId ? { communityId } : {}),
        }
      : {
          communityId: user.communityId ?? "__none__",
          isSharedWithCommunity: true,
        };

    if (
      status &&
      ["DRAFT", "ACTIVE", "EXPIRING", "EXPIRED", "RENEWED", "TERMINATED"].includes(
        status,
      )
    ) {
      where.status = status as
        | "DRAFT"
        | "ACTIVE"
        | "EXPIRING"
        | "EXPIRED"
        | "RENEWED"
        | "TERMINATED";
    }

    const rows = await prisma.convention.findMany({
      where,
      include: {
        community: { select: { id: true, name: true, domain: true } },
        document: {
          select: {
            id: true,
            title: true,
            fileName: true,
            mimeType: true,
            fileSize: true,
            isSharedWithCommunity: true,
          },
        },
      },
      orderBy: { endDate: "asc" },
    });

    const conventions = rows.map((c) => ({
      ...c,
      expiry: computeConventionExpiry(c.endDate, c.status),
    }));

    return NextResponse.json({ conventions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!canManageConvention(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul un administrateur de l'Institut peut créer une convention.",
      );
    }

    const body = createConventionSchema.parse(await request.json());
    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    const signatureDate = body.signatureDate ? new Date(body.signatureDate) : null;

    if (endDate < startDate) {
      throw new AuthorizationError(
        400,
        "INVALID_DATE_RANGE",
        "La date de fin de convention doit être postérieure à la date de début.",
      );
    }

    const prisma = await getPrisma();
    const created = await prisma.convention.create({
      data: {
        reference: body.reference,
        title: body.title,
        objective: body.objective,
        description: body.description,
        communityId: body.communityId,
        signatureDate,
        startDate,
        endDate,
        status: body.status,
        observations: body.observations || null,
        isSharedWithCommunity: body.isSharedWithCommunity,
        isDemo: false,
      },
      include: {
        community: { select: { id: true, name: true, domain: true } },
      },
    });

    await recordAuditLog({
      user,
      action: "CONVENTION_CREATED",
      entityType: "Convention",
      entityId: created.id,
      metadata: {
        reference: created.reference,
        communityId: created.communityId,
        isSharedWithCommunity: created.isSharedWithCommunity,
      },
    });

    return NextResponse.json(
      {
        convention: {
          ...created,
          expiry: computeConventionExpiry(created.endDate, created.status),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
