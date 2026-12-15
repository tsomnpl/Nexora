/** Message unique d’environnement de démonstration — bandeau + exports. */
export const DEMO_ENVIRONMENT_BANNER =
  "ENVIRONNEMENT DE DÉMONSTRATION — Les communautés, événements et indicateurs affichés sont fictifs. Ils illustrent les fonctionnalités de NEXORA et ne constituent pas un registre officiel de l'Institut français du Togo.";

export function communityStatusLabel(
  status: string,
): string {
  if (status === "APPROUVEE" || status === "ACTIVE") return "En activité";
  if (status === "EN_ATTENTE") return "En attente";
  if (status === "REFUSEE") return "Refusée";
  if (status === "INACTIVE") return "En veille";
  if (status === "ARCHIVEE" || status === "ARCHIVED") return "Archivée";
  return status;
}

/** Présentation courte pour cartes publiques (sans inventer de contenu). */
export function shortenPublicDescription(
  description: string,
  maxLength = 160,
): string {
  const normalized = description.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;
  const slice = normalized.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 80 ? slice.slice(0, lastSpace) : slice;
  return `${cut}…`;
}
