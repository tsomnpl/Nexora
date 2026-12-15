import type { CommunityStatus, MembershipStatus } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import type { AuthenticatedUser } from "@/lib/auth/session";
import {
  AuthorizationError,
  isAdmin,
  isResponsable,
} from "@/lib/permissions/rbac";

export const APPROVED_COMMUNITY_STATUS: CommunityStatus = "APPROUVEE";

export function isApprovedCommunityStatus(
  status: CommunityStatus | string,
): boolean {
  return status === "APPROUVEE";
}

export function isPublicListableCommunityStatus(
  status: CommunityStatus | string,
): boolean {
  return status === "APPROUVEE";
}

export function mapLegacyCommunityStatus(
  status: string,
): CommunityStatus {
  switch (status) {
    case "ACTIVE":
    case "APPROUVEE":
      return "APPROUVEE";
    case "INACTIVE":
      return "APPROUVEE";
    case "ARCHIVED":
    case "ARCHIVEE":
      return "ARCHIVEE";
    case "EN_ATTENTE":
      return "EN_ATTENTE";
    case "REFUSEE":
      return "REFUSEE";
    default:
      return "EN_ATTENTE";
  }
}

export async function getMembership(
  userId: string,
  communityId: string,
): Promise<{
  id: string;
  status: MembershipStatus;
  canCreateEvents: boolean;
} | null> {
  const prisma = await getPrisma();
  return prisma.communityMembership.findUnique({
    where: {
      communityId_userId: { communityId, userId },
    },
    select: { id: true, status: true, canCreateEvents: true },
  });
}

export async function isDesignatedCommunityAdmin(
  userId: string,
  communityId: string,
): Promise<boolean> {
  const prisma = await getPrisma();
  const community = await prisma.community.findUnique({
    where: { id: communityId },
    select: { adminUserId: true },
  });
  return Boolean(community?.adminUserId && community.adminUserId === userId);
}

/**
 * Proposition / création d'activité :
 * connecté + communauté APPROUVEE + (admin Institut
 * OU admin désigné de la communauté
 * OU membership ACCEPTEE avec canCreateEvents).
 */
export async function assertCanProposeEvent(
  user: AuthenticatedUser,
  communityId: string | null | undefined,
): Promise<{ communityId: string; communityName: string }> {
  if (!communityId) {
    if (isAdmin(user)) {
      throw new AuthorizationError(
        400,
        "ORPHAN_REQUIRES_EXPLICIT_FLOW",
        "Les événements orphelins ne se créent pas via la proposition standard. Utilisez le flux admin dédié.",
      );
    }
    throw new AuthorizationError(
      403,
      "COMMUNITY_REQUIRED",
      "Une communauté approuvée est requise pour proposer une activité.",
    );
  }

  const prisma = await getPrisma();
  const community = await prisma.community.findUnique({
    where: { id: communityId },
    select: { id: true, name: true, status: true, adminUserId: true },
  });

  if (!community) {
    throw new AuthorizationError(
      404,
      "NOT_FOUND",
      "Communauté organisatrice introuvable.",
    );
  }

  if (!isApprovedCommunityStatus(community.status)) {
    throw new AuthorizationError(
      403,
      "COMMUNITY_NOT_APPROVED",
      "Seules les communautés approuvées par l'Institut peuvent proposer des activités.",
    );
  }

  if (isAdmin(user)) {
    return { communityId: community.id, communityName: community.name };
  }

  if (community.adminUserId === user.id) {
    return { communityId: community.id, communityName: community.name };
  }

  if (isResponsable(user) && user.communityId === community.id) {
    return { communityId: community.id, communityName: community.name };
  }

  const membership = await getMembership(user.id, community.id);
  if (
    membership &&
    membership.status === "ACCEPTEE" &&
    membership.canCreateEvents
  ) {
    return { communityId: community.id, communityName: community.name };
  }

  throw new AuthorizationError(
    403,
    "FORBIDDEN",
    "Proposition refusée : adhésion acceptée et droit de créer des activités requis.",
  );
}

export async function assertCanManageCommunityMembers(
  user: AuthenticatedUser,
  communityId: string,
): Promise<void> {
  if (isAdmin(user)) return;
  if (await isDesignatedCommunityAdmin(user.id, communityId)) return;
  if (isResponsable(user) && user.communityId === communityId) return;
  throw new AuthorizationError(
    403,
    "FORBIDDEN",
    "Seul l'administrateur de la communauté ou l'Institut peut gérer les membres.",
  );
}

export async function assertCanManageCommunityAsAdmin(
  user: AuthenticatedUser,
  communityId: string,
): Promise<void> {
  if (isAdmin(user)) return;
  if (await isDesignatedCommunityAdmin(user.id, communityId)) return;
  if (isResponsable(user) && user.communityId === communityId) return;
  throw new AuthorizationError(
    403,
    "FORBIDDEN",
    "Accès réservé à l'administrateur de cette communauté.",
  );
}
