export type TimelineKind =
  | "REGISTRY_JOIN"
  | "CONVENTION_SIGNED"
  | "CONVENTION_RENEWED"
  | "EVENT_ORGANIZED"
  | "REPORT_VALIDATED"
  | "INSTITUTIONAL_REPORT";

export type CollaborationTimelineItem = {
  id: string;
  kind: TimelineKind;
  title: string;
  description: string;
  occurredAt: Date;
  href?: string | null;
  isDemo?: boolean;
};

type TimelineInput = {
  community: {
    id: string;
    name: string;
    joinedAt: Date;
    isDemo: boolean;
  };
  events: Array<{
    id: string;
    title: string;
    startDate: Date;
    status: string;
    visibility: string;
    reportContent: string | null;
    isDemo: boolean;
  }>;
  /** Uniquement les conventions déjà autorisées à l’affichage (partagées ou admin). */
  conventions?: Array<{
    id: string;
    title: string;
    signatureDate: Date | null;
    status: string;
    isDemo: boolean;
  }>;
  reports?: Array<{
    id: string;
    title: string;
    createdAt: Date;
    type: string;
  }>;
  /** Pages publiques : liens /public/... ; espace privé : /events/... */
  linkMode?: "public" | "private";
};

const KIND_LABEL: Record<TimelineKind, string> = {
  REGISTRY_JOIN: "Intégration dans le registre",
  CONVENTION_SIGNED: "Signature d'une convention",
  CONVENTION_RENEWED: "Renouvellement d'une convention",
  EVENT_ORGANIZED: "Organisation d'un événement",
  REPORT_VALIDATED: "Validation d'un compte rendu",
  INSTITUTIONAL_REPORT: "Publication d'un rapport",
};

export function timelineKindLabel(kind: TimelineKind): string {
  return KIND_LABEL[kind];
}

/**
 * Chronologie alimentée uniquement par des enregistrements fournis
 * (aucun événement inventé). Les conventions confidentielles doivent
 * être filtrées AVANT l'appel (côté routeur).
 */
export function buildCollaborationTimeline(
  input: TimelineInput,
): CollaborationTimelineItem[] {
  const linkMode = input.linkMode ?? "public";
  const items: CollaborationTimelineItem[] = [];

  items.push({
    id: `join-${input.community.id}`,
    kind: "REGISTRY_JOIN",
    title: KIND_LABEL.REGISTRY_JOIN,
    description: `${input.community.name} a été intégrée au registre NEXORA.`,
    occurredAt: input.community.joinedAt,
    isDemo: input.community.isDemo,
  });

  for (const convention of input.conventions ?? []) {
    if (!convention.signatureDate) continue;
    items.push({
      id: `conv-sign-${convention.id}`,
      kind: "CONVENTION_SIGNED",
      title: KIND_LABEL.CONVENTION_SIGNED,
      description: convention.title,
      occurredAt: convention.signatureDate,
      isDemo: convention.isDemo,
    });
    if (convention.status === "RENEWED") {
      items.push({
        id: `conv-renew-${convention.id}`,
        kind: "CONVENTION_RENEWED",
        title: KIND_LABEL.CONVENTION_RENEWED,
        description: convention.title,
        occurredAt: convention.signatureDate,
        isDemo: convention.isDemo,
      });
    }
  }

  for (const event of input.events) {
    if (
      event.visibility !== "PUBLIC" &&
      linkMode === "public"
    ) {
      continue;
    }
    if (!["APPROVED", "COMPLETED"].includes(event.status)) continue;

    items.push({
      id: `evt-${event.id}`,
      kind: "EVENT_ORGANIZED",
      title: KIND_LABEL.EVENT_ORGANIZED,
      description: event.title,
      occurredAt: event.startDate,
      href:
        linkMode === "public"
          ? `/public/events/${event.id}`
          : `/events`,
      isDemo: event.isDemo,
    });

    if (event.status === "COMPLETED" && event.reportContent?.trim()) {
      items.push({
        id: `report-${event.id}`,
        kind: "REPORT_VALIDATED",
        title: KIND_LABEL.REPORT_VALIDATED,
        description: `Compte rendu public — ${event.title}`,
        occurredAt: event.startDate,
        href:
          linkMode === "public"
            ? `/public/events/${event.id}`
            : `/events`,
        isDemo: event.isDemo,
      });
    }
  }

  for (const report of input.reports ?? []) {
    items.push({
      id: `inst-report-${report.id}`,
      kind: "INSTITUTIONAL_REPORT",
      title: KIND_LABEL.INSTITUTIONAL_REPORT,
      description: report.title,
      occurredAt: report.createdAt,
    });
  }

  return items.sort(
    (a, b) => b.occurredAt.getTime() - a.occurredAt.getTime(),
  );
}
