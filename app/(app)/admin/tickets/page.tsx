import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { listSupportTickets } from "@/lib/support/tickets";
import { listAuthorizedAdminUsers } from "@/lib/notifications/service";
import { AdminTicketsClient } from "@/components/admin/admin-tickets-client";

export const dynamic = "force-dynamic";

export default async function AdminTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?redirect_url=/admin/tickets");
  if (!isAdmin(user)) redirect("/dashboard");

  const { ref } = await searchParams;
  const [{ tickets }, admins] = await Promise.all([
    listSupportTickets({ pageSize: 100 }),
    listAuthorizedAdminUsers(),
  ]);

  return (
    <AdminTicketsClient
      currentUserId={user.id}
      highlightRef={ref ?? null}
      adminOptions={admins}
      initialTickets={tickets.map((t) => ({
        id: t.id,
        reference: t.reference,
        subject: t.subject,
        body: t.body,
        category: t.category,
        priority: t.priority,
        status: t.status,
        requesterName: t.requesterName,
        requesterEmail: t.requesterEmail,
        claimedById: t.claimedById,
        claimedByName: t.claimedBy?.fullName ?? null,
        claimedByEmail: t.claimedBy?.email ?? null,
        claimedAt: t.claimedAt?.toISOString() ?? null,
        resolvedAt: t.resolvedAt?.toISOString() ?? null,
        resolutionNote: t.resolutionNote,
        createdAt: t.createdAt.toISOString(),
        lastActivityAt: t.lastActivityAt.toISOString(),
        messageCount: t._count.messages,
      }))}
    />
  );
}
