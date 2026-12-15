import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  requireRole,
  isAdmin,
  handleApiError,
} from "@/lib/permissions/rbac";
import { buildCsvDocument } from "@/lib/exports/csv";
import { DEMO_ENVIRONMENT_BANNER } from "@/lib/public/copy";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const { searchParams } = new URL(request.url);
    const dataset = searchParams.get("dataset") ?? "events";
    const prisma = await getPrisma();

    let csv = "";
    let fileName = "nexora-export.csv";
    let includesDemo = false;

    if (dataset === "communities") {
      const rows = await prisma.community.findMany({
        where: isAdmin(user) ? {} : { id: user.communityId ?? "__none__" },
        orderBy: { name: "asc" },
      });
      includesDemo = rows.some((c) => c.isDemo);
      csv = buildCsvDocument(
        [
          "Nom",
          "Domaine",
          "Statut",
          "Localisation",
          "Responsable",
          "Email",
          "Public",
          "Donnée Démo",
        ],
        rows.map((c) => [
          c.name,
          c.domain,
          c.status,
          c.location,
          c.responsibleName,
          c.email,
          c.isPublic ? "Oui" : "Non",
          c.isDemo ? "Oui" : "Non",
        ]),
      );
      fileName = "nexora-communautes.csv";
    } else if (dataset === "conventions" && isAdmin(user)) {
      const rows = await prisma.convention.findMany({
        include: { community: { select: { name: true } } },
        orderBy: { endDate: "asc" },
      });
      includesDemo = rows.some((c) => c.isDemo);
      csv = buildCsvDocument(
        [
          "Référence",
          "Intitulé",
          "Communauté",
          "Statut",
          "Date Début",
          "Date Fin",
          "Partagée Communauté",
          "Donnée Démo",
        ],
        rows.map((c) => [
          c.reference,
          c.title,
          c.community.name,
          c.status,
          c.startDate.toISOString().slice(0, 10),
          c.endDate.toISOString().slice(0, 10),
          c.isSharedWithCommunity ? "Oui" : "Non",
          c.isDemo ? "Oui" : "Non",
        ]),
      );
      fileName = "nexora-conventions.csv";
    } else {
      const rows = await prisma.event.findMany({
        where: isAdmin(user)
          ? {}
          : { communityId: user.communityId ?? "__none__" },
        include: { community: { select: { name: true } } },
        orderBy: { startDate: "desc" },
      });
      includesDemo = rows.some((e) => e.isDemo);
      csv = buildCsvDocument(
        [
          "Titre",
          "Communauté",
          "Type",
          "Date Début (UTC)",
          "Lieu",
          "Statut",
          "Visibilité",
          "Participations Cumulées",
          "Participants Uniques Déclarés",
          "Donnée Démo",
        ],
        rows.map((e) => [
          e.title,
          e.community?.name ?? 'Sans communauté',
          e.eventType,
          e.startDate.toISOString().slice(0, 10),
          e.location,
          e.status,
          e.visibility,
          e.participantCount,
          e.uniqueParticipantCount ?? "",
          e.isDemo ? "Oui" : "Non",
        ]),
      );
      fileName = "nexora-evenements.csv";
    }

    if (includesDemo) {
      const bom = csv.startsWith("\uFEFF") ? "\uFEFF" : "";
      const body = bom ? csv.slice(1) : csv;
      csv = `${bom}# ${DEMO_ENVIRONMENT_BANNER}\r\n${body}`;
    }

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
