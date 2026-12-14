import Link from "next/link";
import { getPrisma } from "@/lib/db/prisma";
import { PublicSiteHeader } from "@/components/public/site-header";
import { shortenPublicDescription } from "@/lib/public/copy";
import { getPublicViewer } from "@/lib/public/viewer";

export const dynamic = "force-dynamic";

export default async function CommunautesPage() {
  const prisma = await getPrisma();
  const [communities, viewer] = await Promise.all([
    prisma.community.findMany({
      where: { isPublic: true, status: { not: "ARCHIVED" } },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        domain: true,
        location: true,
        responsibleName: true,
        _count: {
          select: {
            events: {
              where: {
                visibility: "PUBLIC",
                status: { in: ["APPROVED", "COMPLETED"] },
              },
            },
          },
        },
      },
    }),
    getPublicViewer(),
  ]);

  return (
    <div className="min-h-screen bg-white">
      <PublicSiteHeader viewer={viewer} />
      <main className="mx-auto max-w-[1240px] px-6 py-12 lg:px-12 space-y-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C6D7]">
            Écosystème
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#082B59] tracking-tight">
            Communautés technologiques de Lomé
          </h1>
          <p className="text-[#475569] leading-relaxed">
            Découvrez les communautés partenaires de l&apos;Institut français du
            Togo et leurs activités publiées.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {communities.map((c) => (
            <Link
              key={c.id}
              href={`/public/communities/${c.id}`}
              className="border border-[#D8E0EA] p-5 hover:border-[#082B59] transition-colors space-y-3"
            >
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#164E8A]">
                {c.domain}
              </div>
              <h2 className="text-lg font-bold text-[#082B59]">{c.name}</h2>
              <p className="text-sm text-[#475569] line-clamp-3">
                {shortenPublicDescription(c.description)}
              </p>
              <p className="text-xs text-[#64748B]">
                {c._count.events} événement{c._count.events > 1 ? "s" : ""}{" "}
                public{c._count.events > 1 ? "s" : ""} · {c.location}
              </p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
