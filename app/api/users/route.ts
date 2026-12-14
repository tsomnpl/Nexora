import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canManageUsers,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { updateUserRoleSchema } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import {
  isAdminAllowlistConfigured,
  isAllowlistedAdminEmail,
} from "@/lib/auth/admin-emails";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    if (!canManageUsers(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "La gestion des utilisateurs est réservée aux administrateurs de l'Institut.",
      );
    }

    const prisma = await getPrisma();
    const [users, communities] = await Promise.all([
      prisma.user.findMany({
        include: { community: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.community.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({ users, communities });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!canManageUsers(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul un administrateur peut modifier les rôles et affectations utilisateurs.",
      );
    }

    const raw = (await request.json()) as { userId?: string };
    if (!raw.userId) {
      throw new AuthorizationError(400, "MISSING_USER_ID", "Identifiant utilisateur requis.");
    }

    const parsed = updateUserRoleSchema.parse(raw);
    const prisma = await getPrisma();

    const target = await prisma.user.findUnique({
      where: { id: raw.userId },
      select: { id: true, email: true, role: true },
    });
    if (!target) {
      throw new AuthorizationError(404, "NOT_FOUND", "Utilisateur introuvable.");
    }

    if (parsed.role === "ADMIN_INSTITUT") {
      if (!isAdminAllowlistConfigured()) {
        throw new AuthorizationError(
          403,
          "ADMIN_ALLOWLIST_REQUIRED",
          "Configurez NEXORA_ADMIN_EMAILS avant d’attribuer le rôle administrateur.",
        );
      }
      if (!isAllowlistedAdminEmail(target.email)) {
        throw new AuthorizationError(
          403,
          "ADMIN_EMAIL_NOT_ALLOWED",
          "Cet email n’est pas dans la liste NEXORA_ADMIN_EMAILS. Seuls les mails autorisés peuvent être administrateurs.",
        );
      }
    }

    const updated = await prisma.user.update({
      where: { id: raw.userId },
      data: {
        role: parsed.role,
        communityId:
          parsed.role === "RESPONSABLE_COMMUNAUTE"
            ? (parsed.communityId ?? null)
            : null,
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
      },
      include: { community: { select: { id: true, name: true } } },
    });

    await recordAuditLog({
      user,
      action: "USER_ROLE_UPDATED",
      entityType: "User",
      entityId: updated.id,
      metadata: {
        targetEmail: updated.email,
        newRole: updated.role,
        communityId: updated.communityId,
        isActive: updated.isActive,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
