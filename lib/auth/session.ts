import { headers } from "next/headers";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { Role } from "@/generated/prisma/client";
import { getIdentity } from "@/cursor/identity";
import { getPrisma } from "@/lib/db/prisma";
import { isClerkConfigured, isCursorHostedApp } from "@/lib/auth/config";
import {
  isAdminAllowlistConfigured,
  shouldGrantAdminRole,
} from "@/lib/auth/admin-emails";
import { isEmailTrustedForPrivilegedRoles } from "@/lib/auth/email-trust";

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

function asDbUser(user: {
  id: string;
  clerkUserId: string;
  fullName: string;
  email: string;
  role: Role;
  communityId: string | null;
  isActive: boolean;
  community: { name: string } | null;
}): DbUserWithCommunity {
  return {
    id: user.id,
    clerkUserId: user.clerkUserId,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    communityId: user.communityId,
    isActive: user.isActive,
    community: user.community,
  };
}

/**
 * Recalcule le rôle à chaque session :
 * 1) email dans NEXORA_ADMIN_EMAILS → ADMIN_INSTITUT
 * 2) sinon utilisateur désigné adminUserId d'une communauté → RESPONSABLE
 * 3) sinon VISITEUR
 * Jamais d'auto-promotion via first-signup / responsibleEmail seul.
 * Metadata Clerk ADMIN n'est acceptée que si l'email est aussi allowlisté.
 */
async function resolveOperationalRole(params: {
  email: string;
  emailVerified: boolean;
  metadataRole: Role | null;
  userId?: string | null;
}): Promise<{ role: Role; communityId: string | null }> {
  // Allowlist admin uniquement si l'e-mail est considéré comme digne de confiance
  // (vérifié, ou absent de preuve négative sous Cursor — voir email-trust).
  if (params.emailVerified && shouldGrantAdminRole(params.email)) {
    return { role: "ADMIN_INSTITUT", communityId: null };
  }

  // Metadata Clerk ADMIN refusée hors allowlist.
  if (params.metadataRole === "ADMIN_INSTITUT") {
    // tombe sur les règles suivantes
  } else if (params.metadataRole === "RESPONSABLE_COMMUNAUTE") {
    // rattachement communauté toujours vérifié ci-dessous (désignation)
  } else if (params.metadataRole === "VISITEUR") {
    return { role: "VISITEUR", communityId: null };
  }

  if (params.emailVerified && params.email.includes("@")) {
    const prisma = await getPrisma();
    const designated = params.userId
      ? await prisma.community.findFirst({
          where: {
            adminUserId: params.userId,
            status: { in: ["APPROUVEE", "EN_ATTENTE"] },
          },
          select: { id: true },
          orderBy: { createdAt: "asc" },
        })
      : await prisma.community.findFirst({
          where: {
            adminUser: {
              email: { equals: params.email, mode: "insensitive" },
            },
            status: { in: ["APPROUVEE", "EN_ATTENTE"] },
          },
          select: { id: true },
          orderBy: { createdAt: "asc" },
        });
    if (designated) {
      return {
        role: "RESPONSABLE_COMMUNAUTE",
        communityId: designated.id,
      };
    }
  }

  return { role: "VISITEUR", communityId: null };
}

async function syncUserRole(
  dbUser: DbUserWithCommunity,
  params: {
    email: string;
    emailVerified: boolean;
    metadataRole: Role | null;
    fullName?: string;
  },
): Promise<DbUserWithCommunity> {
  let resolved = await resolveOperationalRole({
    email: params.email,
    emailVerified: params.emailVerified,
    metadataRole: params.metadataRole,
    userId: dbUser.id,
  });

  // Sans allowlist : ne pas dégrader un ADMIN déjà en base (seed local / transition).
  // Avec allowlist : seuls les emails listés restent / deviennent ADMIN.
  if (
    !isAdminAllowlistConfigured() &&
    dbUser.role === "ADMIN_INSTITUT" &&
    resolved.role !== "ADMIN_INSTITUT"
  ) {
    resolved = { role: "ADMIN_INSTITUT", communityId: null };
  }

  const patch: {
    role?: Role;
    communityId?: string | null;
    fullName?: string;
  } = {};

  if (dbUser.role !== resolved.role) patch.role = resolved.role;
  if (dbUser.communityId !== resolved.communityId) {
    patch.communityId = resolved.communityId;
  }
  if (params.fullName && params.fullName !== dbUser.fullName) {
    patch.fullName = params.fullName;
  }

  if (Object.keys(patch).length === 0) return dbUser;

  const prisma = await getPrisma();
  return prisma.user.update({
    where: { id: dbUser.id },
    data: patch,
    include: { community: { select: { name: true } } },
  });
}

function toAuthUser(
  dbUser: DbUserWithCommunity,
  authProvider: "clerk" | "cursor-preview",
): AuthenticatedUser {
  return {
    id: dbUser.id,
    clerkUserId: dbUser.clerkUserId,
    fullName: dbUser.fullName,
    email: dbUser.email,
    role: dbUser.role,
    communityId: dbUser.communityId,
    communityName: dbUser.community?.name ?? null,
    isActive: dbUser.isActive,
    authProvider,
  };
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

  if (!dbUser) {
    const resolved = await resolveOperationalRole({
      email,
      emailVerified,
      metadataRole,
    });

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
          role: resolved.role,
          communityId: resolved.communityId,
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

  const synced = await syncUserRole(asDbUser(dbUser), {
    email: dbUser.email.includes("@users.nexora.local") ? email : dbUser.email,
    emailVerified:
      emailVerified || !dbUser.email.includes("@users.nexora.local"),
    metadataRole,
    fullName,
  });

  if (!synced.isActive) return null;
  return toAuthUser(synced, "clerk");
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
  const fullName = identity.name?.trim() || "Utilisateur NEXORA";
  const emailForRole = preferredEmail
    ? preferredEmail
    : uniqueFallbackEmail(identity.sub, preferredEmail);
  const emailTrustedForRoles = isEmailTrustedForPrivilegedRoles({
    preferredEmail,
    identityEmailVerified: identity.emailVerified,
    cursorAppId: process.env.CURSOR_APP_ID,
  });

  let dbUser = await prisma.user.findUnique({
    where: { clerkUserId: previewKey },
    include: { community: { select: { name: true } } },
  });

  if (!dbUser) {
    const resolved = await resolveOperationalRole({
      email: emailForRole,
      emailVerified: emailTrustedForRoles,
      metadataRole: null,
    });

    const emailTaken = await prisma.user.findUnique({
      where: { email: emailForRole },
      select: { id: true, clerkUserId: true },
    });
    const createEmail =
      emailTaken && emailTaken.clerkUserId !== previewKey
        ? uniqueFallbackEmail(identity.sub, preferredEmail || emailForRole)
        : emailForRole;

    try {
      dbUser = await prisma.user.upsert({
        where: { clerkUserId: previewKey },
        update: { fullName },
        create: {
          clerkUserId: previewKey,
          fullName,
          email: createEmail,
          role: resolved.role,
          communityId: resolved.communityId,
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
  }

  if (!dbUser) return null;

  // Aligner l'e-mail applicatif sur l'identité Cursor quand disponible
  // (nécessaire pour NEXORA_ADMIN_EMAILS et les rattachements responsable).
  if (
    preferredEmail &&
    preferredEmail.toLowerCase() !== dbUser.email.toLowerCase()
  ) {
    const taken = await prisma.user.findUnique({
      where: { email: preferredEmail },
      select: { id: true, clerkUserId: true },
    });
    if (!taken || taken.clerkUserId === previewKey) {
      dbUser = await prisma.user.update({
        where: { id: dbUser.id },
        data: { email: preferredEmail },
        include: { community: { select: { name: true } } },
      });
    }
  }

  const synced = await syncUserRole(asDbUser(dbUser), {
    email: preferredEmail || dbUser.email,
    // Ne pas réintroduire la confiance via un simple « email contient @ »
    // lorsque l'identité signale explicitement un e-mail non vérifié.
    emailVerified: emailTrustedForRoles,
    metadataRole: null,
    fullName,
  });

  if (!synced.isActive) return null;
  return toAuthUser(synced, "cursor-preview");
}

export async function getCurrentUser(
  request?: Request,
): Promise<AuthenticatedUser | null> {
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
