import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isClerkConfigured, isRodiumConfigured } from "@/lib/auth/config";
import { getDatabaseMode } from "@/lib/db/prisma";
import { SettingsClient } from "@/components/settings/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role === "VISITEUR") redirect("/");

  return (
    <SettingsClient
      clerkConfigured={isClerkConfigured()}
      rodiumConfigured={isRodiumConfigured()}
      databaseMode={getDatabaseMode()}
      userEmail={user.email}
      userRole={user.role}
    />
  );
}
