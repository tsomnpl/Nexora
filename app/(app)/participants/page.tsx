import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { ParticipantsClient } from "@/components/participants/participants-client";

export const dynamic = "force-dynamic";

export default async function ParticipantsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role === "VISITEUR") redirect("/dashboard");
  return <ParticipantsClient />;
}
