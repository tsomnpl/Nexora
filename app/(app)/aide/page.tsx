import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isRodiumConfigured } from "@/lib/auth/config";
import { canUseSupportHelp } from "@/lib/ai/support";
import { SupportChatClient } from "@/components/support/support-chat-client";

export const dynamic = "force-dynamic";

export default async function AidePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!canUseSupportHelp(user)) redirect("/dashboard");

  return (
    <SupportChatClient
      rodiumConfigured={isRodiumConfigured()}
      defaultName={user.fullName}
      defaultEmail={user.email}
      signedIn
    />
  );
}
