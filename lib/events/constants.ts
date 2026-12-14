/** Types d'activités proposables / filtrables sur le portail. */
export const ACTIVITY_TYPES = [
  "Atelier",
  "Formation",
  "Conférence",
  "Meetup",
  "Hackathon",
  "Bootcamp",
  "Table ronde",
  "Projection",
  "Rencontre professionnelle",
  "Autre",
] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

/** Statuts métier ↔ enums Prisma (PROPOSE = en attente, APPROVED+PUBLIC = publié). */
export const EVENT_STATUS_LABELS: Record<string, string> = {
  PROPOSE: "En attente de validation",
  APPROVED: "Approuvé",
  REJECTED: "Refusé",
  COMPLETED: "Terminé",
  CANCELLED: "Annulé",
};

export function isPubliclyListedEvent(event: {
  status: string;
  visibility: string;
}): boolean {
  return (
    event.visibility === "PUBLIC" &&
    (event.status === "APPROVED" || event.status === "COMPLETED")
  );
}
