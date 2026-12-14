import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  requireRole,
  isAdmin,
  handleApiError,
} from "@/lib/permissions/rbac";
import { buildCsvDocument } from "@/lib/exports/csv";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const { searchParams } = new URL(request.url);
    const dataset = searchParams.get("dataset") ?? "events";
    const prisma = await getPrisma();

    let csv = "";
    let fileName = "nexora-export.csv";

    if (dataset === "communities") {
      const rows = await prisma.community.findMany({
        where: isAdmin(user) ? {} : { id: user.communityId ?? "__none__" },
        orderBy: { name: "asc" },
      });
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
      csv = buildCsvDocument(
        [
          "Référence",
          "Intitulé",
          "Communauté",
          "Statut",
          "Date Début",
          "Date Fin",
          "Partagée Communauté",
        ],
        rows.map((c) => [
          c.reference,
          c.title,
          c.community.name,
          c.status,
          c.startDate.toISOString().slice(0, 10),
          c.endDate.toISOString().slice(0, 10),
          c.isSharedWithCommunity ? "Oui" : "Non",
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
        ],
        rows.map((e) => [
          e.title,
          e.community.name,
          e.eventType,
          e.startDate.toISOString().slice(0, 10),
          e.location,
          e.status,
          e.visibility,
          e.participantCount,
          e.uniqueParticipantCount ?? "",
        ]),
      );
      fileName = "nexora-evenements.csv";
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
