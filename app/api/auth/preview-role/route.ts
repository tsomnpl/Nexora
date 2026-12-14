import { NextResponse } from "next/server";
import { z } from "zod";
import { isClerkConfigured } from "@/lib/auth/config";
import {
  requireAuth,
  handleApiError,
  AuthorizationError,
  isAdmin,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { getPrisma } from "@/lib/db/prisma";
import { recordAuditLog } from "@/lib/audit/logger";

const previewRoleSchema = z.object({
  role: z.enum(["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE", "VISITEUR"]),
  communityId: z.string().nullable().optional(),
});

/**
 * Permet de simuler les trois espaces de permissions UNIQUEMENT :
 * - lorsque Clerk n'est pas configuré
 * - et uniquement pour un utilisateur qui possède DÉJÀ le rôle ADMIN_INSTITUT
 *   (compte d'administration pré-ensemencé localement, jamais auto-attribué).
 */
export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    if (isClerkConfigured()) {
      throw new AuthorizationError(
        403,
        "DISABLED_IN_CLERK_MODE",
        "Le changement de rôle d'aperçu est désactivé lorsque Clerk est actif.",
      );
    }

    const user = await requireAuth(request);
    if (!isAdmin(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seuls les administrateurs déjà autorisés peuvent simuler un autre rôle.",
      );
    }

    const body = previewRoleSchema.parse(await request.json());
    const prisma = await getPrisma();

    let resolvedCommunityId: string | null = null;
    if (body.role === "RESPONSABLE_COMMUNAUTE") {
      if (body.communityId) {
        const exists = await prisma.community.findUnique({
          where: { id: body.communityId },
          select: { id: true },
        });
        resolvedCommunityId = exists?.id ?? null;
      }
      if (!resolvedCommunityId) {
        const first = await prisma.community.findFirst({
          orderBy: { name: "asc" },
          select: { id: true },
        });
        resolvedCommunityId = first?.id ?? null;
      }
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        role: body.role,
        communityId: resolvedCommunityId,
      },
      include: { community: { select: { name: true } } },
    });

    await recordAuditLog({
      user,
      action: "PREVIEW_ROLE_SWITCHED",
      entityType: "User",
      entityId: user.id,
      metadata: {
        newRole: updated.role,
        communityId: updated.communityId,
      },
    });

    return NextResponse.json({
      user: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        role: updated.role,
        communityId: updated.communityId,
        communityName: updated.community?.name ?? null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
