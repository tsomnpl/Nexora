import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { listMyTickets } from "@/lib/support/tickets";
import { MyTicketsClient } from "@/components/support/my-tickets-client";

export const dynamic = "force-dynamic";

export default async function MesTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?redirect_url=/mes-tickets");

  const { ref } = await searchParams;
  const tickets = await listMyTickets(user);

  return (
    <MyTicketsClient
      highlightRef={ref ?? null}
      initialTickets={tickets.map((t) => ({
        id: t.id,
        reference: t.reference,
        subject: t.subject,
        status: t.status,
        category: t.category,
        createdAt: t.createdAt.toISOString(),
        lastActivityAt: t.lastActivityAt.toISOString(),
        claimedByName: t.claimedBy?.fullName ?? null,
        messageCount: t._count.messages,
      }))}
    />
  );
}
