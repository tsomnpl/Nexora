import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { CommunitiesClient } from "@/components/communities/communities-client";

export const dynamic = "force-dynamic";

/**
 * Alias admin du registre communautés — même UI que /communities,
 * réservée à ADMIN_INSTITUT (allowlist serveur).
 */
export default async function AdminCommunitiesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?redirect_url=/admin/communities");
  if (!isAdmin(user)) redirect("/dashboard");

  return <CommunitiesClient isAdmin />;
}
