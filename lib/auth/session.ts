import { headers } from "next/headers";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { Role } from "@/generated/prisma/client";
import { getIdentity } from "@/cursor/identity";
import { getPrisma } from "@/lib/db/prisma";
import { isClerkConfigured } from "@/lib/auth/config";

export interface AuthenticatedUser {
  id: string;
  clerkUserId: string;
  fullName: string;
  email: string;
  role: Role;
  communityId: string | null;
  communityName: string | null;
  isActive: boolean;
  authProvider: "clerk" | "cursor-preview";
}

function parseMetadataRole(value: unknown): Role | null {
  if (
    value === "ADMIN_INSTITUT" ||
    value === "RESPONSABLE_COMMUNAUTE" ||
    value === "VISITEUR"
  ) {
    return value;
  }
  return null;
}

function isVerifiedClerkEmail(
  clerkUser: NonNullable<Awaited<ReturnType<typeof currentUser>>>,
  email: string,
): boolean {
  return clerkUser.emailAddresses.some(
    (entry) =>
      entry.emailAddress.toLowerCase() === email.toLowerCase() &&
      entry.verification?.status === "verified",
  );
}

/**
 * Ne rattache jamais un compte existant à une nouvelle identité par simple
 * correspondance d'email : cela permettrait un détournement de session.
 * On crée plutôt une adresse applicative unique liée à l'identité.
 */
function uniqueFallbackEmail(identityKey: string, preferredEmail: string): string {
  const safeKey = identityKey.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
  if (!preferredEmail || !preferredEmail.includes("@")) {
    return `${safeKey}@users.nexora.local`;
  }
  const [local, domain] = preferredEmail.split("@");
  return `${local}+${safeKey}@${domain}`.slice(0, 190);
}

export async function getCurrentUser(
  request?: Request,
): Promise<AuthenticatedUser | null> {
  const prisma = await getPrisma();

  if (isClerkConfigured()) {
    const { userId } = await auth();
    if (!userId) return null;

    let dbUser = await prisma.user.findUnique({
      where: { clerkUserId: userId },
      include: { community: { select: { name: true } } },
    });

    if (!dbUser) {
      const clerkUser = await currentUser();
      if (!clerkUser) return null;

      const preferredEmail =
        clerkUser.primaryEmailAddress?.emailAddress ??
        clerkUser.emailAddresses[0]?.emailAddress ??
        null;
      const emailVerified = preferredEmail
        ? isVerifiedClerkEmail(clerkUser, preferredEmail)
        : false;

      const email =
        preferredEmail && emailVerified
          ? preferredEmail
          : uniqueFallbackEmail(userId, preferredEmail ?? "");

      const fullName =
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
        clerkUser.username ||
        email;

      // Le rôle applicatif ne vient jamais du navigateur.
      // Priorité : métadonnées Clerk (côté serveur) > rattachement responsable > VISITEUR.
      // ADMIN_INSTITUT n'est jamais attribué automatiquement hors metadata Clerk explicite.
      const metadataRole = parseMetadataRole(
        (clerkUser.publicMetadata as Record<string, unknown> | undefined)?.role,
      );

      let matchedCommunity =
        preferredEmail && emailVerified
          ? await prisma.community.findFirst({
              where: {
                responsibleEmail: { equals: preferredEmail, mode: "insensitive" },
              },
              select: { id: true, name: true },
            })
          : null;

      const resolvedRole: Role =
        metadataRole ??
        (matchedCommunity ? "RESPONSABLE_COMMUNAUTE" : "VISITEUR");

      // Pas de réattribution par email : chaque identité Clerk possède son propre profil.
      const emailTaken = await prisma.user.findUnique({
        where: { email },
        select: { id: true, clerkUserId: true },
      });
      const createEmail =
        emailTaken && emailTaken.clerkUserId !== userId
          ? uniqueFallbackEmail(userId, preferredEmail ?? email)
          : email;

      try {
        dbUser = await prisma.user.upsert({
          where: { clerkUserId: userId },
          update: { fullName },
          create: {
            clerkUserId: userId,
            fullName,
            email: createEmail,
            role: resolvedRole,
            communityId:
              resolvedRole === "RESPONSABLE_COMMUNAUTE"
                ? (matchedCommunity?.id ?? null)
                : null,
            isActive: true,
          },
          include: { community: { select: { name: true } } },
        });
      } catch {
        dbUser = await prisma.user.findUnique({
          where: { clerkUserId: userId },
          include: { community: { select: { name: true } } },
        });
        if (!dbUser) return null;
      }
      matchedCommunity = null;
    }

    if (!dbUser.isActive) return null;

    return {
      id: dbUser.id,
      clerkUserId: dbUser.clerkUserId,
      fullName: dbUser.fullName,
      email: dbUser.email,
      role: dbUser.role,
      communityId: dbUser.communityId,
      communityName: dbUser.community?.name ?? null,
      isActive: dbUser.isActive,
      authProvider: "clerk",
    };
  }

  // Fallback Cursor App Identity (aperçu privé / local) — jamais d'élévation automatique.
  const identityInput = request ?? (await headers());
  const identity = await getIdentity(identityInput);
  if (!identity.verified) {
    return null;
  }

  // Les clés API ne sont pas des personnes : pas de profil applicatif humain.
  if (identity.kind !== "person") {
    return null;
  }

  const previewKey = `cursor_preview_${identity.sub}`;
  const preferredEmail = identity.email?.trim() || "";
  const emailVerified = Boolean(identity.emailVerified && preferredEmail);
  const fullName = identity.name?.trim() || "Utilisateur NEXORA";

  let dbUser = await prisma.user.findUnique({
    where: { clerkUserId: previewKey },
    include: { community: { select: { name: true } } },
  });

  if (!dbUser) {
    // Rôle par défaut strict : VISITEUR.
    // L'administrateur local de démonstration est pré-ensemencé avec
    // clerkUserId = cursor_preview_user:dev (voir migrations/002_seed_demo.sql).
    // Aucun "premier arrivé" ne peut s'auto-attribuer ADMIN_INSTITUT.
    const emailCandidate =
      preferredEmail && emailVerified
        ? preferredEmail
        : uniqueFallbackEmail(identity.sub, preferredEmail);

    const emailTaken = await prisma.user.findUnique({
      where: { email: emailCandidate },
      select: { id: true, clerkUserId: true },
    });

    // Ne jamais récupérer un compte existant (surtout un ADMIN) via l'email.
    const createEmail =
      emailTaken && emailTaken.clerkUserId !== previewKey
        ? uniqueFallbackEmail(identity.sub, preferredEmail || emailCandidate)
        : emailCandidate;

    try {
      dbUser = await prisma.user.upsert({
        where: { clerkUserId: previewKey },
        update: { fullName },
        create: {
          clerkUserId: previewKey,
          fullName,
          email: createEmail,
          role: "VISITEUR",
          communityId: null,
          isActive: true,
        },
        include: { community: { select: { name: true } } },
      });
    } catch {
      dbUser = await prisma.user.findUnique({
        where: { clerkUserId: previewKey },
        include: { community: { select: { name: true } } },
      });
      if (!dbUser) return null;
    }
  } else if (fullName && fullName !== dbUser.fullName) {
    dbUser = await prisma.user.update({
      where: { id: dbUser.id },
      data: { fullName },
      include: { community: { select: { name: true } } },
    });
  }

  if (!dbUser.isActive) return null;

  return {
    id: dbUser.id,
    clerkUserId: dbUser.clerkUserId,
    fullName: dbUser.fullName,
    email: dbUser.email,
    role: dbUser.role,
    communityId: dbUser.communityId,
    communityName: dbUser.community?.name ?? null,
    isActive: dbUser.isActive,
    authProvider: "cursor-preview",
  };
}
