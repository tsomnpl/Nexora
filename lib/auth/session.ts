import { headers } from "next/headers";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { Role } from "@/generated/prisma/client";
import { getIdentity } from "@/cursor/identity";
import { getPrisma } from "@/lib/db/prisma";
import { isClerkConfigured, isCursorHostedApp } from "@/lib/auth/config";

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

function uniqueFallbackEmail(identityKey: string, preferredEmail: string): string {
  const safeKey = identityKey.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
  if (!preferredEmail || !preferredEmail.includes("@")) {
    return `${safeKey}@users.nexora.local`;
  }
  const [local, domain] = preferredEmail.split("@");
  return `${local}+${safeKey}@${domain}`.slice(0, 190);
}

/**
 * Sur l'app privée Cursor, le gate a déjà authentifié le viewer.
 * Un rôle VISITEUR provoquait un flash dashboard → redirect `/`.
 * On élève donc vers ADMIN_INSTITUT sauf metadata Clerk explicite.
 */
function shouldElevateVisitorOnCursorHost(): boolean {
  return isCursorHostedApp();
}

type DbUserWithCommunity = {
  id: string;
  clerkUserId: string;
  fullName: string;
  email: string;
  role: Role;
  communityId: string | null;
  isActive: boolean;
  community: { name: string } | null;
};

async function ensureOperatorRole(
  dbUser: DbUserWithCommunity,
  options: { respectExplicitVisitor: boolean },
): Promise<DbUserWithCommunity> {
  if (
    dbUser.role === "VISITEUR" &&
    shouldElevateVisitorOnCursorHost() &&
    !options.respectExplicitVisitor
  ) {
    const prisma = await getPrisma();
    return prisma.user.update({
      where: { id: dbUser.id },
      data: { role: "ADMIN_INSTITUT" },
      include: { community: { select: { name: true } } },
    });
  }
  return dbUser;
}

async function resolveClerkUser(): Promise<AuthenticatedUser | null> {
  if (!isClerkConfigured()) return null;

  const { userId } = await auth();
  if (!userId) return null;

  const prisma = await getPrisma();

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

    const metadataRole = parseMetadataRole(
      (clerkUser.publicMetadata as Record<string, unknown> | undefined)?.role,
    );

    const matchedCommunity =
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
      (matchedCommunity
        ? "RESPONSABLE_COMMUNAUTE"
        : shouldElevateVisitorOnCursorHost()
          ? "ADMIN_INSTITUT"
          : "VISITEUR");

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
  }

  if (!dbUser) return null;

  const clerkUserForMeta = await currentUser().catch(() => null);
  const explicitVisitor =
    parseMetadataRole(
      (clerkUserForMeta?.publicMetadata as Record<string, unknown> | undefined)
        ?.role,
    ) === "VISITEUR";

  const operator = await ensureOperatorRole(
    {
      id: dbUser.id,
      clerkUserId: dbUser.clerkUserId,
      fullName: dbUser.fullName,
      email: dbUser.email,
      role: dbUser.role,
      communityId: dbUser.communityId,
      isActive: dbUser.isActive,
      community: dbUser.community,
    },
    { respectExplicitVisitor: explicitVisitor },
  );

  if (!operator.isActive) return null;

  return {
    id: operator.id,
    clerkUserId: operator.clerkUserId,
    fullName: operator.fullName,
    email: operator.email,
    role: operator.role,
    communityId: operator.communityId,
    communityName: operator.community?.name ?? null,
    isActive: operator.isActive,
    authProvider: "clerk",
  };
}

async function resolveCursorIdentityUser(
  request?: Request,
): Promise<AuthenticatedUser | null> {
  const prisma = await getPrisma();
  const identityInput = request ?? (await headers());
  const identity = await getIdentity(identityInput);
  if (!identity.verified || identity.kind !== "person") {
    return null;
  }

  const previewKey = `cursor_preview_${identity.sub}`;
  const preferredEmail = identity.email?.trim() || "";
  const emailVerified = Boolean(identity.emailVerified && preferredEmail);
  const fullName = identity.name?.trim() || "Utilisateur NEXORA";

  const privateAppOperator =
    identity.appVisibility === "private" || shouldElevateVisitorOnCursorHost();
  const initialRole: Role = privateAppOperator ? "ADMIN_INSTITUT" : "VISITEUR";

  let dbUser = await prisma.user.findUnique({
    where: { clerkUserId: previewKey },
    include: { community: { select: { name: true } } },
  });

  if (!dbUser) {
    const emailCandidate =
      preferredEmail && emailVerified
        ? preferredEmail
        : uniqueFallbackEmail(identity.sub, preferredEmail);

    const emailTaken = await prisma.user.findUnique({
      where: { email: emailCandidate },
      select: { id: true, clerkUserId: true },
    });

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
          role: initialRole,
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
  } else {
    const patch: { fullName?: string; role?: Role } = {};
    if (fullName && fullName !== dbUser.fullName) patch.fullName = fullName;
    if (privateAppOperator && dbUser.role === "VISITEUR") {
      patch.role = "ADMIN_INSTITUT";
    }
    if (Object.keys(patch).length > 0) {
      dbUser = await prisma.user.update({
        where: { id: dbUser.id },
        data: patch,
        include: { community: { select: { name: true } } },
      });
    }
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

export async function getCurrentUser(
  request?: Request,
): Promise<AuthenticatedUser | null> {
  // Sur l'hôte Cursor : identité Cursor d'abord (évite les comptes Clerk VISITEUR
  // créés par un clic « Connexion » qui rebondissent hors du dashboard).
  if (isCursorHostedApp()) {
    const cursorUser = await resolveCursorIdentityUser(request);
    if (cursorUser) return cursorUser;
  }

  const clerkUser = await resolveClerkUser();
  if (clerkUser) return clerkUser;

  if (!isCursorHostedApp()) {
    return resolveCursorIdentityUser(request);
  }

  return null;
}
