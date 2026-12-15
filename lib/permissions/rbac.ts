import { NextResponse } from "next/server";
import type { Role } from "@/generated/prisma/client";
import { getCurrentUser, type AuthenticatedUser } from "@/lib/auth/session";
import {
  isAdminAllowlistConfigured,
  isAllowlistedAdminEmail,
} from "@/lib/auth/admin-emails";

export class AuthorizationError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function requireAuth(
  request?: Request,
): Promise<AuthenticatedUser> {
  const user = await getCurrentUser(request);
  if (!user) {
    throw new AuthorizationError(
      401,
      "UNAUTHENTICATED",
      "Authentification requise pour accéder à cette ressource.",
    );
  }
  return user;
}

export function requireRole(
  user: AuthenticatedUser,
  allowedRoles: Role[],
): void {
  // ADMIN_INSTITUT doit passer par isAdmin() (allowlist NEXORA_ADMIN_EMAILS).
  const allowed = allowedRoles.some((role) => {
    if (role === "ADMIN_INSTITUT") return isAdmin(user);
    if (role === "RESPONSABLE_COMMUNAUTE") return isResponsable(user);
    return user.role === role;
  });
  if (!allowed) {
    throw new AuthorizationError(
      403,
      "FORBIDDEN",
      "Vous ne disposez pas des autorisations nécessaires pour effectuer cette opération.",
    );
  }
}

/**
 * Admin effectif = rôle DB + (si allowlist configurée) email autorisé.
 * Empêche un rôle ADMIN_INSTITUT orphelin hors liste NEXORA_ADMIN_EMAILS.
 */
export function isAdmin(user: AuthenticatedUser): boolean {
  if (user.role !== "ADMIN_INSTITUT") return false;
  if (!isAdminAllowlistConfigured()) {
    // Sans allowlist : le rôle DB suffit (tests / seed local).
    // Sur app Cursor, getCurrentUser n'attribue plus ADMIN sans liste.
    return true;
  }
  return isAllowlistedAdminEmail(user.email);
}

export function isResponsable(user: AuthenticatedUser): boolean {
  return user.role === "RESPONSABLE_COMMUNAUTE";
}

export function canViewCommunity(
  user: AuthenticatedUser,
  community: { id: string; isPublic: boolean },
): boolean {
  // Espace privé : admin voit tout ; responsable uniquement sa communauté.
  // Les pages publiques (/public/...) n'utilisent pas ce helper.
  if (isAdmin(user)) return true;
  if (isResponsable(user)) {
    return user.communityId === community.id;
  }
  return false;
}

export function canManageCommunity(
  user: AuthenticatedUser,
  communityId: string,
): boolean {
  if (isAdmin(user)) return true;
  if (isResponsable(user)) {
    return user.communityId === communityId;
  }
  return false;
}

export function canCreateCommunity(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

export function canArchiveCommunity(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

/**
 * Check synchrone (rôle seul). La proposition réelle doit aussi passer
 * `assertCanProposeEvent` (communauté APPROUVEE + membership + canCreateEvents).
 */
export function canCreateEventForCommunity(
  user: AuthenticatedUser,
  communityId: string,
): boolean {
  if (isAdmin(user)) return true;
  if (isResponsable(user)) {
    return user.communityId === communityId;
  }
  return false;
}

export function canRequestCommunity(user: AuthenticatedUser): boolean {
  return Boolean(user.isActive);
}

export function canApproveCommunity(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

export function canDesignateCommunityAdmin(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

export function canManageEvent(
  user: AuthenticatedUser,
  event: { communityId: string | null },
): boolean {
  if (isAdmin(user)) return true;
  if (isResponsable(user)) {
    return (
      event.communityId !== null && user.communityId === event.communityId
    );
  }
  return false;
}

export function canValidateEvent(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

export function canViewConvention(
  user: AuthenticatedUser,
  convention: { communityId: string; isSharedWithCommunity: boolean },
): boolean {
  if (isAdmin(user)) return true;
  if (isResponsable(user)) {
    return (
      user.communityId === convention.communityId &&
      convention.isSharedWithCommunity
    );
  }
  return false;
}

export function canManageConvention(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

export function canDownloadDocument(
  user: AuthenticatedUser,
  doc: { communityId: string | null; isSharedWithCommunity: boolean },
): boolean {
  if (isAdmin(user)) return true;
  if (isResponsable(user)) {
    return (
      doc.communityId !== null &&
      user.communityId === doc.communityId &&
      doc.isSharedWithCommunity
    );
  }
  return false;
}

export function canUseAIFeature(
  user: AuthenticatedUser,
  feature:
    | "CHAT_ASSISTANT"
    | "EVENT_REPORT"
    | "IMPACT_ANALYSIS"
    | "SMART_ALERTS"
    | "INSTITUTIONAL_REPORT",
  targetCommunityId?: string | null,
): boolean {
  if (isAdmin(user)) return true;
  if (isResponsable(user) && feature === "EVENT_REPORT") {
    return Boolean(targetCommunityId && user.communityId === targetCommunityId);
  }
  return false;
}

export function canViewAuditLogs(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

export function canManageUsers(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

export function canManageSettings(user: AuthenticatedUser): boolean {
  return isAdmin(user);
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AuthorizationError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.status },
    );
  }
  if (error instanceof Error && error.name === "ZodError") {
    return NextResponse.json(
      {
        error: "Les données soumises sont invalides.",
        code: "VALIDATION_ERROR",
        details: error.message,
      },
      { status: 400 },
    );
  }
  console.error("[NEXORA API Error]", error);
  return NextResponse.json(
    {
      error: "Une erreur interne est survenue lors du traitement de la requête.",
      code: "INTERNAL_ERROR",
    },
    { status: 500 },
  );
}
