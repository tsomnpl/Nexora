/**
 * Opérations sensibles admin — garde-fous applicatifs.
 * La biométrie / passkeys Clerk reste le facteur fort côté identité ;
 * ici on journalise et on exige une confirmation explicite côté API.
 */

export const SENSITIVE_COMMUNITY_ACTIONS = [
  "COMMUNITY_ARCHIVED",
  "COMMUNITY_DEACTIVATED",
  "COMMUNITY_PURGE_REQUESTED",
  "COMMUNITY_PURGED",
] as const;

export type SensitiveCommunityAction =
  (typeof SENSITIVE_COMMUNITY_ACTIONS)[number];

/**
 * Phrase de confirmation pour purge — le client doit renvoyer
 * exactement le nom de la communauté (pas un booléen).
 */
export function assertDestructiveNameConfirmation(
  expectedName: string,
  provided: string | null | undefined,
): boolean {
  return Boolean(provided && provided.trim() === expectedName);
}
