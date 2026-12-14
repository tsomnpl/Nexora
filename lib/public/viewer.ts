import { getCurrentUser } from "@/lib/auth/session";
import type { PublicViewer } from "@/components/public/site-header";

/** Viewer pour le header public (sans données sensibles). */
export async function getPublicViewer(): Promise<PublicViewer> {
  const user = await getCurrentUser();
  if (!user) return null;
  return { fullName: user.fullName, email: user.email };
}
