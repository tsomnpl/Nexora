import { GuestTicketTrackClient } from "@/components/support/guest-ticket-track-client";

export const dynamic = "force-dynamic";

export default async function GuestTicketTrackPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; token?: string }>;
}) {
  const { ref, token } = await searchParams;
  return (
    <div className="min-h-screen bg-[#F3F6FA] px-4 py-10">
      <div className="mx-auto max-w-xl">
        <h1 className="text-2xl font-bold text-[#082B59]">Suivi de ticket</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Accès sécurisé par référence et jeton — sans exposer les autres
          tickets.
        </p>
        <div className="mt-6">
          <GuestTicketTrackClient
            initialRef={ref ?? ""}
            initialToken={token ?? ""}
          />
        </div>
      </div>
    </div>
  );
}
