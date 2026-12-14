import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { listSupportTickets } from "@/lib/support/tickets";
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
  const tickets = await listSupportTickets({ limit: 150 });

  return (
    <AdminTicketsClient
      currentUserId={user.id}
      highlightRef={ref ?? null}
      initialTickets={tickets.map((t) => ({
        id: t.id,
        reference: t.reference,
        subject: t.subject,
        body: t.body,
        status: t.status,
        requesterName: t.requesterName,
        requesterEmail: t.requesterEmail,
        claimedById: t.claimedById,
        claimedByName: t.claimedBy?.fullName ?? null,
        claimedByEmail: t.claimedBy?.email ?? null,
        claimedAt: t.claimedAt?.toISOString() ?? null,
        resolvedAt: t.resolvedAt?.toISOString() ?? null,
        resolutionNote: t.resolutionNote,
        emailNotifyStatus: t.emailNotifyStatus,
        emailNotifyDetail: t.emailNotifyDetail,
        createdAt: t.createdAt.toISOString(),
        messageCount: t._count.messages,
      }))}
    />
  );
}
