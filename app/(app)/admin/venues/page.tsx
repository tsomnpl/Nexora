import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { getPrisma } from "@/lib/db/prisma";
import { AdminVenuesClient } from "@/components/admin/venues-client";

export const dynamic = "force-dynamic";

export default async function AdminVenuesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!isAdmin(user)) redirect("/dashboard");

  const prisma = await getPrisma();
  const venues = await prisma.venue.findMany({
    orderBy: { name: "asc" },
    include: {
      rooms: { orderBy: { name: "asc" } },
    },
  });

  return (
    <AdminVenuesClient
      initial={venues.map((v) => ({
        ...v,
        createdAt: v.createdAt.toISOString(),
        updatedAt: v.updatedAt.toISOString(),
        rooms: v.rooms.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
        })),
      }))}
    />
  );
}
