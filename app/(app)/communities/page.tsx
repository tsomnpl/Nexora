import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { CommunitiesClient } from "@/components/communities/communities-client";

export const dynamic = "force-dynamic";

export default async function CommunitiesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role === "VISITEUR") redirect("/dashboard");

  return <CommunitiesClient isAdmin={isAdmin(user)} />;
}
