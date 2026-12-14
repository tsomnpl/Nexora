import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { ImpactClient } from "@/components/impact/impact-client";

export const dynamic = "force-dynamic";

export default async function ImpactPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role === "VISITEUR") redirect("/dashboard");
  return <ImpactClient isAdmin={isAdmin(user)} />;
}
