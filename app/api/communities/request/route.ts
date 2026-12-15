import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canRequestCommunity,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { requestCommunitySchema, slugify } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import { notifyAuthorizedAdmins } from "@/lib/notifications/service";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!canRequestCommunity(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Connexion requise pour demander la création d'une communauté.",
      );
    }

    const body = requestCommunitySchema.parse(await request.json());
    const prisma = await getPrisma();

    let slug = slugify(body.name);
    const slugExists = await prisma.community.findUnique({ where: { slug } });
    if (slugExists) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const created = await prisma.community.create({
      data: {
        name: body.name,
        slug,
        description: body.description,
        domain: body.domain,
        email: body.email,
        phone: body.phone || null,
        website: body.website || null,
        socialLinks: {} as Prisma.InputJsonValue,
        location: body.location,
        responsibleName: body.responsibleName,
        responsibleEmail: body.responsibleEmail,
        status: "EN_ATTENTE",
        isPublic: false,
        isDemo: false,
        requestedById: user.id,
      },
    });

    await notifyAuthorizedAdmins({
      category: "COMMUNITY_REQUESTED",
      title: `Demande de communauté : ${created.name}`,
      message: `${user.fullName} a demandé la création de « ${created.name} » (${created.domain}).`,
      resourceUrl: "/admin/communities",
      excludeUserId: user.id,
    });

    await recordAuditLog({
      user,
      action: "COMMUNITY_REQUESTED",
      entityType: "Community",
      entityId: created.id,
      metadata: { name: created.name, domain: created.domain },
    });

    return NextResponse.json({ community: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
