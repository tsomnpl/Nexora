import type {
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from "@/generated/prisma/client";

export const TICKET_CATEGORIES: Array<{
  value: SupportTicketCategory;
  label: string;
}> = [
  { value: "ACCOUNT", label: "Problème de compte" },
  { value: "LOGIN", label: "Problème de connexion" },
  { value: "COMMUNITY", label: "Problème de communauté" },
  { value: "EVENT", label: "Problème d’événement" },
  { value: "REGISTRATION", label: "Problème d’inscription" },
  { value: "TECHNICAL", label: "Problème technique" },
  { value: "OTHER", label: "Autre" },
];

export const TICKET_STATUS_LABELS: Record<SupportTicketStatus, string> = {
  OPEN: "Nouveau",
  CLAIMED: "Pris en charge", // legacy
  IN_PROGRESS: "Pris en charge",
  WAITING_USER: "En attente d’informations",
  RESOLVED: "Résolu",
  CLOSED: "Fermé",
};

export const TICKET_PRIORITY_LABELS: Record<SupportTicketPriority, string> = {
  LOW: "Basse",
  NORMAL: "Normale",
  HIGH: "Haute",
};

export function categoryLabel(value: SupportTicketCategory): string {
  return TICKET_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}
