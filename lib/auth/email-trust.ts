/**
 * Confiance accordée à un e-mail d'identité pour les rôles privilégiés
 * (allowlist admin, etc.).
 *
 * - emailVerified === true → confiance
 * - emailVerified === false → jamais de confiance (même sur Cursor)
 * - emailVerified absent + CURSOR_APP_ID → confiance (plateforme déjà gated)
 */
export function isEmailTrustedForPrivilegedRoles(params: {
  preferredEmail: string;
  identityEmailVerified: boolean | null | undefined;
  cursorAppId?: string | null;
}): boolean {
  if (!params.preferredEmail.trim()) return false;
  if (params.identityEmailVerified === true) return true;
  if (params.identityEmailVerified === false) return false;
  return Boolean(params.cursorAppId?.trim());
}
