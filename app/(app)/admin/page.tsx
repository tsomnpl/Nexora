import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { getPrisma } from "@/lib/db/prisma";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?redirect_url=/admin");
  if (!isAdmin(user)) redirect("/dashboard");

  const prisma = await getPrisma();
  const now = new Date();

  const [
    communities,
    pending,
    published,
    ongoing,
    upcoming,
    completed,
    registrations,
    recentProposals,
  ] = await Promise.all([
    prisma.community.count({ where: { status: "APPROUVEE" } }),
    prisma.event.count({ where: { status: "PROPOSE" } }),
    prisma.event.count({
      where: { status: "APPROVED", visibility: "PUBLIC" },
    }),
    prisma.event.count({
      where: {
        status: { in: ["APPROVED", "COMPLETED"] },
        startDate: { lte: now },
        endDate: { gte: now },
      },
    }),
    prisma.event.count({
      where: { status: "APPROVED", startDate: { gt: now } },
    }),
    prisma.event.count({ where: { status: "COMPLETED" } }),
    prisma.eventRegistration.count({
      where: { status: { in: ["CONFIRMED", "ATTENDED"] } },
    }),
    prisma.event.findMany({
      where: { status: "PROPOSE" },
      orderBy: { createdAt: "desc" },
      take: 8,
      select: {
        id: true,
        title: true,
        createdAt: true,
        community: { select: { name: true } },
        contactName: true,
      },
    }),
  ]);

  const openTickets = await prisma.supportTicket.count({
    where: { status: { in: ["OPEN", "IN_PROGRESS", "WAITING_USER", "CLAIMED"] } },
  });

  const tiles = [
    { label: "Communautés", value: communities, href: "/admin/communities" },
    { label: "Tickets ouverts", value: openTickets, href: "/admin/tickets" },
    { label: "En attente", value: pending, href: "/admin/events?status=PROPOSE" },
    { label: "Publiés", value: published, href: "/admin/events?status=APPROVED" },
    { label: "En cours", value: ongoing, href: "/admin/events" },
    { label: "À venir", value: upcoming, href: "/admin/events" },
    { label: "Terminés", value: completed, href: "/admin/events" },
    { label: "Inscriptions", value: registrations, href: "/admin/registrations" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#082B59]">
          Administration NEXORA
        </h1>
        <p className="text-sm text-[#64748B]">
          Pilotage institutionnel — validation, publication et inscriptions.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href}>
            <Card className="border-[#D8E0EA] shadow-none hover:border-[#082B59] transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  {t.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold tabular-nums text-[#082B59]">
                  {t.value}
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="border-[#D8E0EA] shadow-none">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59]">
            Dernières propositions
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentProposals.length === 0 ? (
            <p className="text-sm text-[#64748B]">Aucune proposition en attente.</p>
          ) : (
            recentProposals.map((p) => (
              <Link
                key={p.id}
                href={`/events`}
                className="flex items-center justify-between border border-[#E2E8F0] px-3 py-2 text-sm hover:border-[#082B59]"
              >
                <span className="font-medium text-[#082B59]">{p.title}</span>
                <span className="text-xs text-[#64748B]">
                  {p.community?.name ?? 'Sans communauté'}
                </span>
              </Link>
            ))
          )}
          <div className="flex flex-wrap gap-3 pt-3 text-sm">
            <Link href="/admin/events" className="text-[#164E8A] underline">
              Modérer les événements
            </Link>
            <Link href="/admin/tickets" className="text-[#164E8A] underline">
              Tickets support
            </Link>
            <Link href="/admin/users" className="text-[#164E8A] underline">
              Utilisateurs
            </Link>
            <Link href="/admin/venues" className="text-[#164E8A] underline">
              Lieux &amp; salles
            </Link>
            <Link href="/admin/registrations" className="text-[#164E8A] underline">
              Inscriptions
            </Link>
            <Link
              href="/admin/settings/security"
              className="text-[#164E8A] underline"
            >
              Sécurité &amp; Passkeys
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
