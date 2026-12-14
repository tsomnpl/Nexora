import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { NotificationsClient } from "@/components/notifications/notifications-client";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role === "VISITEUR") redirect("/dashboard");
  return <NotificationsClient />;
}
