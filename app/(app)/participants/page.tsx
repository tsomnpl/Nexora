import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { ParticipantsClient } from "@/components/participants/participants-client";

export const dynamic = "force-dynamic";

export default async function ParticipantsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return <ParticipantsClient />;
}
