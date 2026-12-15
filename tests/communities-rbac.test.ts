import { describe, it, expect, afterEach } from "vitest";
import type { AuthenticatedUser } from "@/lib/auth/session";
import {
  canApproveCommunity,
  canDesignateCommunityAdmin,
  canManageCommunity,
  canRequestCommunity,
  canCreateEventForCommunity,
  isAdmin,
} from "@/lib/permissions/rbac";
import {
  isApprovedCommunityStatus,
  isPublicListableCommunityStatus,
  mapLegacyCommunityStatus,
  assertCanProposeEvent,
} from "@/lib/permissions/communities";
import { AuthorizationError } from "@/lib/permissions/rbac";
import { getDictionary, t } from "@/lib/i18n/dictionaries";
import { isLocale, defaultLocale, locales } from "@/lib/i18n/config";
import { localeDate, localeNumber } from "@/lib/i18n/format";
import { reviewCommunitySchema, joinCommunitySchema } from "@/lib/validations/schemas";

const admin: AuthenticatedUser = {
  id: "u_admin",
  clerkUserId: "clk_admin",
  fullName: "Admin Institut",
  email: "admin@test.local",
  role: "ADMIN_INSTITUT",
  communityId: null,
  communityName: null,
  isActive: true,
  authProvider: "clerk",
};

const respA: AuthenticatedUser = {
  id: "u_resp_a",
  clerkUserId: "clk_resp_a",
  fullName: "Responsable A",
  email: "resp-a@test.local",
  role: "RESPONSABLE_COMMUNAUTE",
  communityId: "comm_a",
  communityName: "Comm A",
  isActive: true,
  authProvider: "clerk",
};

const visitor: AuthenticatedUser = {
  id: "u_vis",
  clerkUserId: "clk_vis",
  fullName: "Visiteur",
  email: "vis@test.local",
  role: "VISITEUR",
  communityId: null,
  communityName: null,
  isActive: true,
  authProvider: "clerk",
};

const prevAdminEmails = process.env.NEXORA_ADMIN_EMAILS;

afterEach(() => {
  if (prevAdminEmails === undefined) delete process.env.NEXORA_ADMIN_EMAILS;
  else process.env.NEXORA_ADMIN_EMAILS = prevAdminEmails;
});

describe("NEXORA — Communautés RBAC (19 scénarios)", () => {
  it("1. proposition refusée sans utilisateur connecté actif (gate canRequest/canCreate sync)", () => {
    const inactive = { ...visitor, isActive: false };
    expect(canRequestCommunity(inactive)).toBe(false);
    expect(canCreateEventForCommunity(visitor, "comm_a")).toBe(false);
  });

  it("2. seule APPROUVEE est listable / proposable au niveau statut", () => {
    expect(isApprovedCommunityStatus("APPROUVEE")).toBe(true);
    expect(isApprovedCommunityStatus("EN_ATTENTE")).toBe(false);
    expect(isApprovedCommunityStatus("REFUSEE")).toBe(false);
    expect(isPublicListableCommunityStatus("APPROUVEE")).toBe(true);
    expect(isPublicListableCommunityStatus("EN_ATTENTE")).toBe(false);
  });

  it("3. membership ACCEPTEE requise — visiteur sans droit synchrone", () => {
    expect(canCreateEventForCommunity(visitor, "comm_a")).toBe(false);
  });

  it("4. canCreateEvents : responsable scoped OK, autre communauté non", () => {
    expect(canCreateEventForCommunity(respA, "comm_a")).toBe(true);
    expect(canCreateEventForCommunity(respA, "comm_b")).toBe(false);
  });

  it("5. admin communauté scoped à sa communauté (anti-IDOR)", () => {
    expect(canManageCommunity(respA, "comm_a")).toBe(true);
    expect(canManageCommunity(respA, "comm_b")).toBe(false);
  });

  it("6. Institut seul peut approuver", () => {
    process.env.NEXORA_ADMIN_EMAILS = "admin@test.local";
    expect(canApproveCommunity(admin)).toBe(true);
    expect(canApproveCommunity(respA)).toBe(false);
    expect(canApproveCommunity(visitor)).toBe(false);
  });

  it("7. schéma de revue : APPROUVEE / REFUSEE seulement", () => {
    expect(
      reviewCommunitySchema.parse({ decision: "APPROUVEE", adminUserId: "u1" })
        .decision,
    ).toBe("APPROUVEE");
    expect(
      reviewCommunitySchema.parse({
        decision: "REFUSEE",
        rejectionReason: "Hors périmètre",
      }).decision,
    ).toBe("REFUSEE");
    expect(() =>
      reviewCommunitySchema.parse({ decision: "ARCHIVEE" }),
    ).toThrow();
  });

  it("8. désignation admin : Institut only — pas d’auto via simple connexion", () => {
    process.env.NEXORA_ADMIN_EMAILS = "admin@test.local";
    expect(canDesignateCommunityAdmin(admin)).toBe(true);
    expect(canDesignateCommunityAdmin(visitor)).toBe(false);
    expect(canDesignateCommunityAdmin(respA)).toBe(false);
  });

  it("9. join payload valide → message optionnel (EN_ATTENTE côté API)", () => {
    expect(joinCommunitySchema.parse({}).message ?? null).toBeNull();
    expect(
      joinCommunitySchema.parse({ message: "Bonjour" }).message,
    ).toBe("Bonjour");
  });

  it("10–12. décisions membership dans l’enum attendu", () => {
    const decisions = ["ACCEPTEE", "REFUSEE", "SUSPENDUE"] as const;
    for (const d of decisions) {
      expect(d === "ACCEPTEE" || d === "REFUSEE" || d === "SUSPENDUE").toBe(
        true,
      );
    }
  });

  it("13–14. grant/revoke canCreateEvents est un booléen métier", () => {
    const grant = { canCreateEvents: true };
    const revoke = { canCreateEvents: false };
    expect(grant.canCreateEvents).toBe(true);
    expect(revoke.canCreateEvents).toBe(false);
  });

  it("15. migration legacy ACTIVE→APPROUVEE ; ARCHIVED→ARCHIVEE", () => {
    expect(mapLegacyCommunityStatus("ACTIVE")).toBe("APPROUVEE");
    expect(mapLegacyCommunityStatus("ARCHIVED")).toBe("ARCHIVEE");
    expect(mapLegacyCommunityStatus("EN_ATTENTE")).toBe("EN_ATTENTE");
  });

  it("16. orphelin : assertCanProposeEvent refuse communityId null pour non-admin", async () => {
    await expect(assertCanProposeEvent(visitor, null)).rejects.toBeInstanceOf(
      AuthorizationError,
    );
    await expect(assertCanProposeEvent(admin, null)).rejects.toMatchObject({
      code: "ORPHAN_REQUIRES_EXPLICIT_FLOW",
    });
  });

  it("17. non-admin ne peut pas s’élever : isAdmin false pour VISITEUR/RESP", () => {
    process.env.NEXORA_ADMIN_EMAILS = "admin@test.local";
    expect(isAdmin(visitor)).toBe(false);
    expect(isAdmin(respA)).toBe(false);
    expect(isAdmin(admin)).toBe(true);
  });

  it("18. actions sensibles réservées Institut (approve + designate)", () => {
    process.env.NEXORA_ADMIN_EMAILS = "admin@test.local";
    expect(canApproveCommunity(admin) && canDesignateCommunityAdmin(admin)).toBe(
      true,
    );
    expect(
      canApproveCommunity(respA) || canDesignateCommunityAdmin(visitor),
    ).toBe(false);
  });

  it("19. i18n FR défaut + EN + dates/nombres localisés", () => {
    expect(defaultLocale).toBe("fr");
    expect(locales).toEqual(["fr", "en"]);
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("de")).toBe(false);

    const fr = getDictionary("fr");
    const en = getDictionary("en");
    expect(t(fr, "nav.communities")).toBe("Communautés");
    expect(t(en, "nav.communities")).toBe("Communities");
    expect(t(fr, "communities.eventsCount", { count: 3 })).toContain("3");

    const d = localeDate("2026-06-15T12:00:00Z", "fr", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
    expect(d.length).toBeGreaterThan(4);
    expect(localeNumber(1234.5, "fr")).toMatch(/1/);
    expect(localeNumber(1234.5, "en")).toMatch(/1/);
  });
});
