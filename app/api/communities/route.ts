import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  isResponsable,
  canCreateCommunity,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { createCommunitySchema, slugify } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const prisma = await getPrisma();
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "";
    const domain = searchParams.get("domain")?.trim() ?? "";
    const sortBy = searchParams.get("sortBy") ?? "name";
    const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
    const pageSize = Math.min(
      50,
      Math.max(1, Number(searchParams.get("pageSize") ?? "20")),
    );

    const where: Prisma.CommunityWhereInput = {};

    if (isResponsable(user)) {
      where.id = user.communityId ?? "__none__";
    } else if (!isAdmin(user)) {
      where.isPublic = true;
      where.status = "APPROUVEE";
    }

    if (
      status &&
      ["EN_ATTENTE", "APPROUVEE", "REFUSEE", "ARCHIVEE"].includes(status)
    ) {
      where.status = status as
        | "EN_ATTENTE"
        | "APPROUVEE"
        | "REFUSEE"
        | "ARCHIVEE";
    }
    if (domain) {
      where.domain = domain;
    }
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { domain: { contains: search, mode: "insensitive" } },
        { responsibleName: { contains: search, mode: "insensitive" } },
        { location: { contains: search, mode: "insensitive" } },
      ];
    }

    const orderBy: Prisma.CommunityOrderByWithRelationInput =
      sortBy === "recent"
        ? { createdAt: "desc" }
        : sortBy === "domain"
          ? { domain: "asc" }
          : { name: "asc" };

    const [total, items, domainsRaw] = await Promise.all([
      prisma.community.count({ where }),
      prisma.community.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          events: {
            select: { status: true, participantCount: true },
          },
          _count: {
            select: {
              events: true,
              conventions: isAdmin(user)
                ? true
                : { where: { isSharedWithCommunity: true } },
            },
          },
        },
      }),
      prisma.community.findMany({
        where: isAdmin(user)
          ? {}
          : isResponsable(user)
            ? { id: user.communityId ?? "__none__" }
            : { isPublic: true },
        select: { domain: true },
        distinct: ["domain"],
      }),
    ]);

    const communities = items.map((c) => {
      const completedEvents = c.events.filter((e) => e.status === "COMPLETED");
      const cumulativeParticipants = completedEvents.reduce(
        (sum, e) => sum + e.participantCount,
        0,
      );
      return {
        id: c.id,
        name: c.name,
        slug: c.slug,
        logo: c.logo,
        description: c.description,
        domain: c.domain,
        email: isAdmin(user) || isResponsable(user) ? c.email : null,
        phone: isAdmin(user) || isResponsable(user) ? c.phone : null,
        website: c.website,
        socialLinks: c.socialLinks,
        location: c.location,
        responsibleName: c.responsibleName,
        responsibleEmail:
          isAdmin(user) || isResponsable(user) ? c.responsibleEmail : null,
        status: c.status,
        isPublic: c.isPublic,
        isDemo: c.isDemo,
        joinedAt: c.joinedAt,
        eventsCount: c._count.events,
        completedEventsCount: completedEvents.length,
        cumulativeParticipants,
        conventionsCount: isAdmin(user) || isResponsable(user) ? c._count.conventions : 0,
      };
    });

    return NextResponse.json({
      communities,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
      domains: domainsRaw.map((d) => d.domain).sort(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!canCreateCommunity(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul un administrateur de l'Institut peut enregistrer une nouvelle communauté.",
      );
    }

    const body = createCommunitySchema.parse(await request.json());
    const prisma = await getPrisma();

    let slug = slugify(body.name);
    const slugExists = await prisma.community.findUnique({ where: { slug } });
    if (slugExists) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const status = body.status === "EN_ATTENTE" ? "EN_ATTENTE" : body.status;
    const adminUserId = body.adminUserId ?? null; // may be null — designation optional at create

    if (status === "APPROUVEE" && adminUserId) {
      const adminUser = await prisma.user.findUnique({
        where: { id: adminUserId },
        select: { id: true, isActive: true },
      });
      if (!adminUser?.isActive) {
        throw new AuthorizationError(
          400,
          "INVALID_ADMIN",
          "Administrateur désigné invalide.",
        );
      }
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
        socialLinks: (body.socialLinks ?? {}) as Prisma.InputJsonValue,
        location: body.location,
        responsibleName: body.responsibleName,
        responsibleEmail: body.responsibleEmail,
        status,
        isPublic: status === "APPROUVEE" ? body.isPublic : false,
        isDemo: false,
        adminUserId: adminUserId,
        reviewedAt: status === "APPROUVEE" ? new Date() : null,
      },
    });

    if (adminUserId && status === "APPROUVEE") {
      await prisma.communityMembership.upsert({
        where: {
          communityId_userId: { communityId: created.id, userId: adminUserId },
        },
        create: {
          communityId: created.id,
          userId: adminUserId,
          status: "ACCEPTEE",
          canCreateEvents: true,
          decidedAt: new Date(),
        },
        update: {
          status: "ACCEPTEE",
          canCreateEvents: true,
          decidedAt: new Date(),
        },
      });
      await prisma.user.update({
        where: { id: adminUserId },
        data: { role: "RESPONSABLE_COMMUNAUTE", communityId: created.id },
      });
    }

    await recordAuditLog({
      user,
      action: "COMMUNITY_CREATED",
      entityType: "Community",
      entityId: created.id,
      metadata: {
        name: created.name,
        domain: created.domain,
        status: created.status,
        adminUserId,
      },
    });

    return NextResponse.json({ community: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
