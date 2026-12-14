import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canViewConvention,
  canManageConvention,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { updateConventionSchema } from "@/lib/validations/schemas";
import { computeConventionExpiry } from "@/lib/conventions/alerts";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);
    const { id } = await context.params;
    const prisma = await getPrisma();

    const convention = await prisma.convention.findUnique({
      where: { id },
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
    });

    if (!convention) {
      throw new AuthorizationError(404, "NOT_FOUND", "Convention introuvable.");
    }

    if (!canViewConvention(user, convention)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Accès refusé à cette convention confidentielle.",
      );
    }

    return NextResponse.json({
      convention: {
        ...convention,
        expiry: computeConventionExpiry(convention.endDate, convention.status),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const { id } = await context.params;

    if (!canManageConvention(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul un administrateur peut modifier une convention.",
      );
    }

    const parsed = updateConventionSchema.parse(await request.json());
    const prisma = await getPrisma();

    const data: Prisma.ConventionUpdateInput = {
      ...(parsed.reference !== undefined ? { reference: parsed.reference } : {}),
      ...(parsed.title !== undefined ? { title: parsed.title } : {}),
      ...(parsed.objective !== undefined ? { objective: parsed.objective } : {}),
      ...(parsed.description !== undefined
        ? { description: parsed.description }
        : {}),
      ...(parsed.signatureDate !== undefined
        ? {
            signatureDate: parsed.signatureDate
              ? new Date(parsed.signatureDate)
              : null,
          }
        : {}),
      ...(parsed.startDate !== undefined
        ? { startDate: new Date(parsed.startDate) }
        : {}),
      ...(parsed.endDate !== undefined
        ? { endDate: new Date(parsed.endDate) }
        : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(parsed.observations !== undefined
        ? { observations: parsed.observations || null }
        : {}),
      ...(parsed.isSharedWithCommunity !== undefined
        ? { isSharedWithCommunity: parsed.isSharedWithCommunity }
        : {}),
    };

    const updated = await prisma.convention.update({
      where: { id },
      data,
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
    });

    // Synchroniser le partage du document associé si modifié
    if (
      parsed.isSharedWithCommunity !== undefined &&
      updated.documentId
    ) {
      await prisma.document.update({
        where: { id: updated.documentId },
        data: { isSharedWithCommunity: parsed.isSharedWithCommunity },
      });
    }

    await recordAuditLog({
      user,
      action: "CONVENTION_UPDATED",
      entityType: "Convention",
      entityId: id,
      metadata: { fields: Object.keys(data) },
    });

    return NextResponse.json({
      convention: {
        ...updated,
        expiry: computeConventionExpiry(updated.endDate, updated.status),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const { id } = await context.params;

    if (!canManageConvention(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul un administrateur peut résilier une convention.",
      );
    }

    const prisma = await getPrisma();
    const updated = await prisma.convention.update({
      where: { id },
      data: { status: "TERMINATED" },
    });

    await recordAuditLog({
      user,
      action: "CONVENTION_TERMINATED",
      entityType: "Convention",
      entityId: id,
      metadata: { reference: updated.reference },
    });

    return NextResponse.json({ convention: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
