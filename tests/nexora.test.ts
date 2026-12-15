import { describe, it, expect, afterEach } from "vitest";
import type { AuthenticatedUser } from "@/lib/auth/session";
import {
  canViewCommunity,
  canManageCommunity,
  canCreateEventForCommunity,
  canValidateEvent,
  canViewConvention,
  canManageConvention,
  canDownloadDocument,
  canUseAIFeature,
  canViewAuditLogs,
  canManageUsers,
} from "@/lib/permissions/rbac";
import { computeConventionExpiry } from "@/lib/conventions/alerts";
import {
  assertSameOriginWrite,
  clientIpFromRequest,
} from "@/lib/security/csrf";
import { isEmailTrustedForPrivilegedRoles } from "@/lib/auth/email-trust";
import { callRodiumChat } from "@/lib/ai/rodium";
import { buildCsvDocument } from "@/lib/exports/csv";
import { generateInstitutionalReportPdf } from "@/lib/exports/pdf";
import { getPrisma } from "@/lib/db/prisma";
import { computeSmartAlerts, getDashboardMetrics } from "@/lib/analytics/metrics";
import {
  createSignedDownloadToken,
  verifySignedDownloadToken,
} from "@/lib/security/signed-url";
import {
  DEMO_ENVIRONMENT_BANNER,
  shortenPublicDescription,
} from "@/lib/public/copy";
import { buildCollaborationTimeline } from "@/lib/public/timeline";
import { loadPublicPortalData } from "@/lib/public/metrics";
import { matchSupportFaq } from "@/lib/ai/support";
import {
  getAdminAllowlistEmails,
  isAllowlistedAdminEmail,
  shouldGrantAdminRole,
} from "@/lib/auth/admin-emails";
import {
  isAdmin,
  requireRole,
  AuthorizationError,
} from "@/lib/permissions/rbac";
import { isPubliclyListedEvent } from "@/lib/events/constants";
import { makeConfirmationCode } from "@/lib/events/registrations";
import { resolveClerkWebhookRole } from "@/lib/auth/webhook-roles";
import { canUseSupportRodium } from "@/lib/ai/support";

const adminUser: AuthenticatedUser = {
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
  communityId: "comm_pylome_demo",
  communityName: "PyLomé Lab",
  isActive: true,
  authProvider: "clerk",
};

const visitor: AuthenticatedUser = {
  id: "u_vis",
  clerkUserId: "clk_vis",
  fullName: "Visiteur Public",
  email: "vis@test.local",
  role: "VISITEUR",
  communityId: null,
  communityName: null,
  isActive: true,
  authProvider: "clerk",
};

describe("NEXORA — Couche centrale de permissions RBAC", () => {
  it("empêche un responsable d'accéder ou modifier une autre communauté (anti-IDOR)", () => {
    expect(canViewCommunity(respA, { id: "comm_pylome_demo", isPublic: false })).toBe(true);
    expect(canViewCommunity(respA, { id: "comm_cloud_demo", isPublic: true })).toBe(false);
    expect(canManageCommunity(respA, "comm_pylome_demo")).toBe(true);
    expect(canManageCommunity(respA, "comm_cloud_demo")).toBe(false);
    expect(canCreateEventForCommunity(respA, "comm_pylome_demo")).toBe(true);
    expect(canCreateEventForCommunity(respA, "comm_cloud_demo")).toBe(false);
  });

  it("cloisonne strictement les conventions et documents confidentiels", () => {
    // Admin voit tout
    expect(
      canViewConvention(adminUser, {
        communityId: "comm_cloud_demo",
        isSharedWithCommunity: false,
      }),
    ).toBe(true);
    expect(canManageConvention(adminUser)).toBe(true);

    // Responsable voit uniquement sa communauté ET uniquement si partagé
    expect(
      canViewConvention(respA, {
        communityId: "comm_pylome_demo",
        isSharedWithCommunity: true,
      }),
    ).toBe(true);
    expect(
      canViewConvention(respA, {
        communityId: "comm_pylome_demo",
        isSharedWithCommunity: false,
      }),
    ).toBe(false);
    expect(
      canViewConvention(respA, {
        communityId: "comm_cloud_demo",
        isSharedWithCommunity: true,
      }),
    ).toBe(false);

    // Visiteur jamais
    expect(
      canViewConvention(visitor, {
        communityId: "comm_pylome_demo",
        isSharedWithCommunity: true,
      }),
    ).toBe(false);
    expect(
      canDownloadDocument(visitor, {
        communityId: "comm_pylome_demo",
        isSharedWithCommunity: true,
      }),
    ).toBe(false);
  });

  it("réserve la validation d'événements, les journaux et les utilisateurs à ADMIN_INSTITUT", () => {
    expect(canValidateEvent(adminUser)).toBe(true);
    expect(canValidateEvent(respA)).toBe(false);
    expect(canViewAuditLogs(adminUser)).toBe(true);
    expect(canViewAuditLogs(respA)).toBe(false);
    expect(canManageUsers(adminUser)).toBe(true);
    expect(canManageUsers(respA)).toBe(false);
  });

  it("contrôle finement les accès IA Rodium par rôle et communauté", () => {
    expect(canUseAIFeature(adminUser, "CHAT_ASSISTANT")).toBe(true);
    expect(canUseAIFeature(respA, "CHAT_ASSISTANT")).toBe(false);
    expect(canUseAIFeature(respA, "EVENT_REPORT", "comm_pylome_demo")).toBe(true);
    expect(canUseAIFeature(respA, "EVENT_REPORT", "comm_cloud_demo")).toBe(false);
    expect(canUseAIFeature(visitor, "EVENT_REPORT", "comm_pylome_demo")).toBe(false);
  });
});

describe("NEXORA — Portail public événements / inscriptions", () => {
  it("n'affiche publiquement que APPROVED/COMPLETED + PUBLIC", () => {
    expect(
      isPubliclyListedEvent({ status: "APPROVED", visibility: "PUBLIC" }),
    ).toBe(true);
    expect(
      isPubliclyListedEvent({ status: "PROPOSE", visibility: "PUBLIC" }),
    ).toBe(false);
    expect(
      isPubliclyListedEvent({ status: "APPROVED", visibility: "PRIVATE" }),
    ).toBe(false);
  });

  it("génère un code de confirmation d'inscription", () => {
    const code = makeConfirmationCode();
    expect(code.startsWith("NX-")).toBe(true);
    expect(code.length).toBeGreaterThan(6);
  });
});

describe("NEXORA — Allowlist emails admin (NEXORA_ADMIN_EMAILS)", () => {
  const prev = process.env.NEXORA_ADMIN_EMAILS;

  afterEach(() => {
    if (prev === undefined) delete process.env.NEXORA_ADMIN_EMAILS;
    else process.env.NEXORA_ADMIN_EMAILS = prev;
  });

  it("parse une liste d'emails séparés par virgule", () => {
    process.env.NEXORA_ADMIN_EMAILS =
      " Admin@Institut.tg , directeur@ift.tg;autre@ift.tg ";
    expect(getAdminAllowlistEmails()).toEqual([
      "admin@institut.tg",
      "directeur@ift.tg",
      "autre@ift.tg",
    ]);
    expect(isAllowlistedAdminEmail("ADMIN@institut.tg")).toBe(true);
    expect(isAllowlistedAdminEmail("inconnu@ift.tg")).toBe(false);
    expect(shouldGrantAdminRole("directeur@ift.tg")).toBe(true);
    expect(shouldGrantAdminRole("vis@test.local")).toBe(false);
  });

  it("refuse isAdmin si le rôle est ADMIN mais l'email hors allowlist", () => {
    process.env.NEXORA_ADMIN_EMAILS = "seul@ift.tg";
    expect(isAdmin(adminUser)).toBe(false);
    expect(
      isAdmin({
        ...adminUser,
        email: "seul@ift.tg",
      }),
    ).toBe(true);
  });

  it("refuse requireRole(ADMIN) si l'email est hors allowlist", () => {
    process.env.NEXORA_ADMIN_EMAILS = "seul@ift.tg";
    expect(() => requireRole(adminUser, ["ADMIN_INSTITUT"])).toThrow(
      AuthorizationError,
    );
    expect(() =>
      requireRole({ ...adminUser, email: "seul@ift.tg" }, ["ADMIN_INSTITUT"]),
    ).not.toThrow();
  });

  it("ignore public_metadata ADMIN hors allowlist dans le webhook Clerk", () => {
    process.env.NEXORA_ADMIN_EMAILS = "admin@ift.tg";
    expect(
      resolveClerkWebhookRole({
        email: "intrus@example.com",
        metadataRole: "ADMIN_INSTITUT",
        matchedCommunityId: null,
      }).role,
    ).toBe("VISITEUR");
    expect(
      resolveClerkWebhookRole({
        email: "admin@ift.tg",
        metadataRole: "VISITEUR",
        matchedCommunityId: null,
      }).role,
    ).toBe("ADMIN_INSTITUT");
  });

  it("réserve Rodium de l’aide aux admin/responsable", () => {
    process.env.NEXORA_ADMIN_EMAILS = "admin@test.local";
    expect(canUseSupportRodium(adminUser)).toBe(true);
    expect(
      canUseSupportRodium({
        ...adminUser,
        id: "u_v",
        role: "VISITEUR",
        email: "vis@test.local",
      }),
    ).toBe(false);
  });
});

describe("NEXORA — Alertes déterministes d'échéance de conventions", () => {
  const refNow = new Date("2026-12-14T10:00:00Z");

  it("détecte les paliers 90j, 60j, 30j, 7j et expirées", () => {
    expect(computeConventionExpiry("2026-12-01T00:00:00Z", "ACTIVE", refNow).alertLevel).toBe("EXPIRED");
    expect(computeConventionExpiry("2026-12-18T00:00:00Z", "ACTIVE", refNow).alertLevel).toBe("URGENT_7");
    expect(computeConventionExpiry("2027-01-05T00:00:00Z", "ACTIVE", refNow).alertLevel).toBe("URGENT_30");
    expect(computeConventionExpiry("2027-02-01T00:00:00Z", "ACTIVE", refNow).alertLevel).toBe("WARNING_60");
    expect(computeConventionExpiry("2027-03-01T00:00:00Z", "ACTIVE", refNow).alertLevel).toBe("NOTICE_90");
    expect(computeConventionExpiry("2027-09-01T00:00:00Z", "ACTIVE", refNow).alertLevel).toBe("OK");
  });
});

describe("NEXORA — Sécurité CSRF Sec-Fetch-Site", () => {
  it("bloque les requêtes d'écriture cross-site et autorise same-origin/none", () => {
    const crossSiteReq = new Request("http://localhost/api/events", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site" },
    });
    expect(() => assertSameOriginWrite(crossSiteReq)).toThrow();

    const sameOriginReq = new Request("http://localhost/api/events", {
      method: "POST",
      headers: { "sec-fetch-site": "same-origin" },
    });
    expect(() => assertSameOriginWrite(sameOriginReq)).not.toThrow();
  });

  it("autorise une écriture sans en-tête Sec-Fetch-Site (comportement intentionnel)", () => {
    const bare = new Request("http://localhost/api/events", { method: "POST" });
    expect(() => assertSameOriginWrite(bare)).not.toThrow();
  });
});

describe("NEXORA — Rate-limit IP (dernier hop XFF)", () => {
  it("utilise le dernier hop X-Forwarded-For, pas le premier spoofable", () => {
    const req = new Request("http://localhost/api/public/registrations", {
      method: "POST",
      headers: {
        "x-forwarded-for": "1.2.3.4, 10.0.0.1, 203.0.113.9",
      },
    });
    expect(clientIpFromRequest(req)).toBe("203.0.113.9");
  });

  it("retombe sur x-real-ip puis anonymous", () => {
    const withReal = new Request("http://localhost/x", {
      headers: { "x-real-ip": "198.51.100.7" },
    });
    expect(clientIpFromRequest(withReal)).toBe("198.51.100.7");
    expect(clientIpFromRequest(new Request("http://localhost/x"))).toBe(
      "anonymous",
    );
  });
});

describe("NEXORA — Confiance e-mail pour rôles privilégiés", () => {
  it("refuse un e-mail explicitement non vérifié même avec CURSOR_APP_ID", () => {
    expect(
      isEmailTrustedForPrivilegedRoles({
        preferredEmail: "admin@example.com",
        identityEmailVerified: false,
        cursorAppId: "app_123",
      }),
    ).toBe(false);
  });

  it("accepte un e-mail vérifié, ou non renseigné sous Cursor", () => {
    expect(
      isEmailTrustedForPrivilegedRoles({
        preferredEmail: "admin@example.com",
        identityEmailVerified: true,
        cursorAppId: null,
      }),
    ).toBe(true);
    expect(
      isEmailTrustedForPrivilegedRoles({
        preferredEmail: "admin@example.com",
        identityEmailVerified: undefined,
        cursorAppId: "app_123",
      }),
    ).toBe(true);
    expect(
      isEmailTrustedForPrivilegedRoles({
        preferredEmail: "admin@example.com",
        identityEmailVerified: undefined,
        cursorAppId: null,
      }),
    ).toBe(false);
  });
});

describe("NEXORA — Rodium.AI gestion honnête hors configuration", () => {
  it("ne simule jamais de fausse réponse IA lorsque RODIUM_API_KEY est absente", async () => {
    const prev = process.env.RODIUM_API_KEY;
    const prevAlt = process.env.RODIUMAI_API_KEY;
    delete process.env.RODIUM_API_KEY;
    delete process.env.RODIUMAI_API_KEY;
    try {
      const res = await callRodiumChat({
        messages: [{ role: "user", content: "Bonjour" }],
      });
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.code).toBe("NOT_CONFIGURED");
        expect(res.status).toBe(503);
      }
    } finally {
      if (prev) process.env.RODIUM_API_KEY = prev;
      if (prevAlt) process.env.RODIUMAI_API_KEY = prevAlt;
    }
  });
});

describe("NEXORA — Exports PDF et CSV sécurisés", () => {
  it("protège les cellules CSV contre l'injection de formules et inclut le BOM UTF-8", () => {
    const csv = buildCsvDocument(["Nom", "Score"], [["=SUM(A1:A2)", 42]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("'=SUM(A1:A2)");
  });

  it("génère un document PDF institutionnel valide", () => {
    const bytes = generateInstitutionalReportPdf({
      title: "Rapport Test NEXORA",
      type: "QUARTERLY",
      periodStart: "2026-07-01",
      periodEnd: "2026-12-14",
      generatedAt: "2026-12-14 10:00",
      executiveSummary: "Synthèse de test générée depuis les données réelles.",
      contentMarkdown: "## Observations\nDynamique positive observée.",
      metricsSnapshot: {
        totalCommunities: 6,
        activeCommunities: 5,
        totalEvents: 13,
        completedEvents: 9,
        cumulativeParticipants: 489,
        activeConventions: 4,
      },
    });
    const header = Buffer.from(bytes.slice(0, 5)).toString("ascii");
    expect(header).toBe("%PDF-");
    expect(bytes.byteLength).toBeGreaterThan(1000);
  });
});

describe("NEXORA — Intégration PostgreSQL / Prisma + Signatures + Analytics", () => {
  it("calcule les métriques réelles et alertes déterministes depuis PostgreSQL", async () => {
    const prisma = await getPrisma();
    const communitiesCount = await prisma.community.count();
    expect(communitiesCount).toBeGreaterThanOrEqual(6);

    const adminMetrics = await getDashboardMetrics({
      user: adminUser,
      periodDays: 365,
    });
    expect(adminMetrics.kpis.totalCommunities).toBe(communitiesCount);
    expect(adminMetrics.kpis.completedEvents).toBeGreaterThan(0);
    expect(adminMetrics.kpis.cumulativeParticipants).toBeGreaterThan(0);

    // Un responsable ne voit que les métriques de sa communauté
    const respMetrics = await getDashboardMetrics({
      user: respA,
      periodDays: 365,
    });
    expect(respMetrics.kpis.totalCommunities).toBe(1);

    const alerts = await computeSmartAlerts(adminUser);
    expect(alerts.some((a) => a.category === "CONVENTION_EXPIRY")).toBe(true);
    expect(alerts.some((a) => a.category === "MISSING_REPORT")).toBe(true);
  });

  it("valide les jetons signés HMAC à durée limitée pour le téléchargement privé", async () => {
    const { token, exp } = await createSignedDownloadToken("doc_conv_pylome", "u_admin", 300);
    const valid = await verifySignedDownloadToken("doc_conv_pylome", "u_admin", exp, token);
    const wrongUser = await verifySignedDownloadToken("doc_conv_pylome", "u_resp_a", exp, token);
    const expired = await verifySignedDownloadToken("doc_conv_pylome", "u_admin", 1000, token);

    expect(valid).toBe(true);
    expect(wrongUser).toBe(false);
    expect(expired).toBe(false);
  });
});

describe("NEXORA — Portail public (cohérence & chronologie)", () => {
  it("raccourcit les descriptions sans inventer de contenu", () => {
    expect(shortenPublicDescription("Court")).toBe("Court");
    const long = "A".repeat(200);
    expect(shortenPublicDescription(long, 160).endsWith("…")).toBe(true);
    expect(shortenPublicDescription(long, 160).length).toBeLessThanOrEqual(160);
  });

  it("expose le bandeau de démonstration unifié", () => {
    expect(DEMO_ENVIRONMENT_BANNER).toContain("ENVIRONNEMENT DE DÉMONSTRATION");
    expect(DEMO_ENVIRONMENT_BANNER).toContain("Institut français du Togo");
  });

  it("construit une chronologie uniquement à partir des données fournies", () => {
    const items = buildCollaborationTimeline({
      community: {
        id: "c1",
        name: "PyLomé Lab",
        joinedAt: new Date("2025-01-01T00:00:00Z"),
        isDemo: true,
      },
      events: [
        {
          id: "e1",
          title: "Atelier Python",
          startDate: new Date("2025-06-01T00:00:00Z"),
          status: "COMPLETED",
          visibility: "PUBLIC",
          reportContent: "## Compte rendu",
          isDemo: true,
        },
        {
          id: "e-private",
          title: "Réunion privée",
          startDate: new Date("2025-07-01T00:00:00Z"),
          status: "APPROVED",
          visibility: "PRIVATE",
          reportContent: null,
          isDemo: true,
        },
      ],
      conventions: [
        {
          id: "cv1",
          title: "Convention partagée",
          signatureDate: new Date("2025-02-01T00:00:00Z"),
          status: "APPROUVEE",
          isDemo: true,
        },
      ],
      linkMode: "public",
    });

    expect(items.some((i) => i.kind === "REGISTRY_JOIN")).toBe(true);
    expect(items.some((i) => i.kind === "CONVENTION_SIGNED")).toBe(true);
    expect(items.some((i) => i.kind === "EVENT_ORGANIZED")).toBe(true);
    expect(items.some((i) => i.kind === "REPORT_VALIDATED")).toBe(true);
    expect(items.some((i) => i.description.includes("Réunion privée"))).toBe(
      false,
    );
  });

  it("calcule des agrégats publics cohérents avec le seed (hors liste tronquée)", async () => {
    const prisma = await getPrisma();
    const data = await loadPublicPortalData(prisma);

    // Legacy INACTIVE seed row is APPROUVEE but unpublished after RBAC migration.
    expect(data.stats.publicCommunities).toBe(5);
    expect(data.stats.eventsCompleted).toBe(9);
    expect(data.stats.eventsUpcoming).toBe(2);
    expect(data.stats.cumulativeParticipations).toBe(489);
    expect(data.stats.domainsCount).toBe(5);
    expect(
      data.communities.reduce((sum, c) => sum + c.publicEventCount, 0),
    ).toBe(10);
    expect(data.stats.recentListParticipations).toBeLessThanOrEqual(
      data.stats.cumulativeParticipations,
    );
  });

  it("associe les questions d’aide aux fiches FAQ sans inventer de contenu", () => {
    const hits = matchSupportFaq("Je n’arrive pas à me connecter avec Clerk");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.id).toBe("login");
    expect(hits[0]?.answer.toLowerCase()).toContain("mon espace");
  });
});

describe("NEXORA — Tickets support internes", () => {
  it("crée un ticket, notifie les admins, claim exclusif, note interne filtrée, résout", async () => {
    const {
      createSupportTicket,
      claimSupportTicket,
      resolveSupportTicket,
      addTicketMessage,
      getTicketForOwner,
      getTicketByGuestProof,
      reassignSupportTicket,
    } = await import("@/lib/support/tickets");
    const prisma = await getPrisma();

    const a1 = await prisma.user.upsert({
      where: { email: "admin-tickets-1@test.nexora.local" },
      create: {
        id: "u_tkt_admin_1",
        clerkUserId: "clk_tkt_admin_1",
        fullName: "Admin Tickets 1",
        email: "admin-tickets-1@test.nexora.local",
        role: "ADMIN_INSTITUT",
      },
      update: { role: "ADMIN_INSTITUT", isActive: true },
    });
    const a2 = await prisma.user.upsert({
      where: { email: "admin-tickets-2@test.nexora.local" },
      create: {
        id: "u_tkt_admin_2",
        clerkUserId: "clk_tkt_admin_2",
        fullName: "Admin Tickets 2",
        email: "admin-tickets-2@test.nexora.local",
        role: "ADMIN_INSTITUT",
      },
      update: { role: "ADMIN_INSTITUT", isActive: true },
    });
    const owner = await prisma.user.upsert({
      where: { email: "owner-tickets@test.nexora.local" },
      create: {
        id: "u_tkt_owner",
        clerkUserId: "clk_tkt_owner",
        fullName: "Owner Tickets",
        email: "owner-tickets@test.nexora.local",
        role: "VISITEUR",
      },
      update: {},
    });

    const admin1: AuthenticatedUser = {
      ...adminUser,
      id: a1.id,
      email: a1.email,
      clerkUserId: a1.clerkUserId,
      fullName: a1.fullName,
    };
    const admin2: AuthenticatedUser = {
      ...adminUser,
      id: a2.id,
      email: a2.email,
      clerkUserId: a2.clerkUserId,
      fullName: a2.fullName,
    };
    const ownerUser: AuthenticatedUser = {
      ...visitor,
      id: owner.id,
      email: owner.email,
      clerkUserId: owner.clerkUserId,
      fullName: owner.fullName,
    };

    const beforeNotifs = await prisma.notification.count({
      where: { category: "SUPPORT_TICKET", userId: a1.id },
    });

    const { ticket, accessToken } = await createSupportTicket({
      subject: "Problème de validation événement",
      body: "Je n’arrive pas à valider une proposition depuis ce matin.",
      category: "EVENT",
      requesterName: "Owner Tickets",
      requesterEmail: owner.email,
      source: "vitest",
      user: ownerUser,
    });

    expect(ticket.reference).toMatch(/^NEX-\d{8}-[A-F0-9]+$/);
    expect(ticket.status).toBe("OPEN");
    expect(ticket.category).toBe("EVENT");
    expect(accessToken).toBeTruthy();

    const afterNotifs = await prisma.notification.count({
      where: { category: "SUPPORT_TICKET", userId: a1.id },
    });
    expect(afterNotifs).toBeGreaterThan(beforeNotifs);

    const claimed = await claimSupportTicket(ticket.id, admin1);
    expect(claimed.status).toBe("IN_PROGRESS");
    expect(claimed.claimedById).toBe(admin1.id);

    await expect(claimSupportTicket(ticket.id, admin2)).rejects.toThrow(
      /Déjà pris|autre admin/i,
    );

    await reassignSupportTicket(ticket.id, admin1, admin2.id, "Handoff test");
    const reassigned = await prisma.supportTicket.findUniqueOrThrow({
      where: { id: ticket.id },
    });
    expect(reassigned.claimedById).toBe(admin2.id);

    await addTicketMessage({
      ticketId: ticket.id,
      author: admin2,
      body: "Note interne secrète",
      isInternal: true,
    });
    await addTicketMessage({
      ticketId: ticket.id,
      author: admin2,
      body: "Réponse publique visible",
      isInternal: false,
    });

    const forOwner = await getTicketForOwner(ticket.id, ownerUser);
    expect(forOwner).toBeTruthy();
    expect(forOwner!.messages.every((m) => !m.isInternal)).toBe(true);
    expect(
      forOwner!.messages.some((m) => m.body.includes("Réponse publique")),
    ).toBe(true);
    expect(
      forOwner!.messages.some((m) => m.body.includes("Note interne")),
    ).toBe(false);

    const guest = await getTicketByGuestProof({
      reference: ticket.reference,
      accessToken: accessToken!,
    });
    expect(guest).toBeTruthy();
    expect(guest!.messages.every((m) => !m.isInternal)).toBe(true);

    const badGuest = await getTicketByGuestProof({
      reference: ticket.reference,
      accessToken: "wrong-token-value-xxxxxxxxxxxx",
    });
    expect(badGuest).toBeNull();

    const resolved = await resolveSupportTicket(
      ticket.id,
      admin2,
      "Corrigé côté validation.",
    );
    expect(resolved.status).toBe("RESOLVED");
    expect(resolved.resolutionNote).toContain("Corrigé");
  });
});

