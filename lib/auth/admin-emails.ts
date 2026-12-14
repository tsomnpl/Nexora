/**
 * Allowlist des emails autorisés pour le rôle ADMIN_INSTITUT.
 * Variable : NEXORA_ADMIN_EMAILS (emails séparés par virgule, point-virgule ou saut de ligne).
 * Exemple : admin@institutfrancais.tg,directeur@ift.tg
 */

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function getAdminAllowlistEmails(): string[] {
  const raw = process.env.NEXORA_ADMIN_EMAILS?.trim() ?? "";
  if (!raw) return [];
  return [
    ...new Set(
      raw
        .split(/[,;\n]+/)
        .map(normalizeEmail)
        .filter((e) => e.includes("@")),
    ),
  ];
}

export function isAdminAllowlistConfigured(): boolean {
  return getAdminAllowlistEmails().length > 0;
}

export function isAllowlistedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = normalizeEmail(email);
  return getAdminAllowlistEmails().includes(normalized);
}

/**
 * Indique si cet email doit porter le rôle ADMIN_INSTITUT.
 * Uniquement si l'email figure dans NEXORA_ADMIN_EMAILS.
 * Sans allowlist configurée → false (pas d'auto-promotion).
 */
export function shouldGrantAdminRole(email: string | null | undefined): boolean {
  return isAllowlistedAdminEmail(email);
}

export function getAdminAllowlistPublicStatus(): {
  configured: boolean;
  count: number;
} {
  const emails = getAdminAllowlistEmails();
  return { configured: emails.length > 0, count: emails.length };
}
