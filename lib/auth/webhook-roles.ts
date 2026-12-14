import type { Role } from "@/generated/prisma/client";
import { shouldGrantAdminRole } from "@/lib/auth/admin-emails";

/**
 * Résolution de rôle pour le webhook Clerk.
 * Ne jamais faire confiance à public_metadata.role pour ADMIN_INSTITUT :
 * seul NEXORA_ADMIN_EMAILS (ou rattachement responsable) décide.
 */
export function resolveClerkWebhookRole(params: {
  email: string;
  metadataRole?: string | null;
  matchedCommunityId?: string | null;
}): { role: Role; communityId: string | null } {
  const email = params.email.trim();

  if (shouldGrantAdminRole(email)) {
    return { role: "ADMIN_INSTITUT", communityId: null };
  }

  // Metadata ADMIN hors allowlist → ignorée (anti-promotion).
  if (params.matchedCommunityId) {
    return {
      role: "RESPONSABLE_COMMUNAUTE",
      communityId: params.matchedCommunityId,
    };
  }

  if (params.metadataRole === "RESPONSABLE_COMMUNAUTE") {
    // Sans communauté matchée, on refuse le rôle orphelin.
    return { role: "VISITEUR", communityId: null };
  }

  return { role: "VISITEUR", communityId: null };
}
