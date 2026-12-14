import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin, isResponsable } from "@/lib/permissions/rbac";
import { getPrisma } from "@/lib/db/prisma";
import { AdminRegistrationsClient } from "@/components/admin/registrations-client";

export const dynamic = "force-dynamic";

export default async function AdminRegistrationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!isAdmin(user) && !isResponsable(user)) redirect("/dashboard");

  const prisma = await getPrisma();
  const registrations = await prisma.eventRegistration.findMany({
    where: isAdmin(user)
      ? {}
      : { event: { communityId: user.communityId ?? "__none__" } },
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      confirmationCode: true,
      fullName: true,
      email: true,
      phone: true,
      organization: true,
      status: true,
      createdAt: true,
      event: {
        select: { id: true, title: true, startDate: true },
      },
    },
  });

  return (
    <AdminRegistrationsClient
      initial={registrations.map((r) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
        event: {
          ...r.event,
          startDate: r.event.startDate.toISOString(),
        },
      }))}
      isAdmin={isAdmin(user)}
    />
  );
}
