import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export interface ReportPdfInput {
  title: string;
  type: string;
  periodStart: string;
  periodEnd: string;
  generatedAt: string;
  executiveSummary: string;
  contentMarkdown: string;
  observations?: string | null;
  recommendations?: string | null;
  generatedByAI?: boolean;
  metricsSnapshot: {
    totalCommunities?: number;
    activeCommunities?: number;
    totalEvents?: number;
    completedEvents?: number;
    cumulativeParticipants?: number;
    activeConventions?: number;
    eventsSummary?: {
      title: string;
      community: string;
      date: string;
      type: string;
      participants: number;
    }[];
  };
}

export function generateInstitutionalReportPdf(input: ReportPdfInput): Uint8Array {
  const doc = new jsPDF({ unit: "mm", format: "a4" });

  // Bandeau institutionnel NEXORA (#082B59 + accent #00C6D7)
  doc.setFillColor(8, 43, 89);
  doc.rect(0, 0, 210, 34, "F");
  doc.setFillColor(0, 198, 215);
  doc.rect(0, 34, 210, 2.5, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("NEXORA", 16, 15);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 198, 215);
  doc.text("Connecter les communautés. Mesurer l'impact.", 16, 22);

  doc.setTextColor(226, 232, 240);
  doc.setFontSize(8.5);
  doc.text("Rapport institutionnel — Hackathon Les Pros de la Tech", 16, 29);

  // Titre & métadonnées
  let y = 46;
  doc.setTextColor(8, 43, 89);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(input.title, 178);
  doc.text(titleLines, 16, y);
  y += titleLines.length * 6.5 + 3;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Type : ${input.type}   |   Période : ${input.periodStart} au ${input.periodEnd}   |   Généré le : ${input.generatedAt} (GMT / Lomé)`,
    16,
    y,
  );
  y += 5;
  if (input.generatedByAI) {
    doc.setTextColor(22, 78, 138);
    doc.text("Synthèse narrative assistée par Rodium.AI (chiffres vérifiés côté serveur)", 16, y);
    y += 5;
  }

  // Résumé exécutif
  y += 3;
  doc.setFillColor(243, 246, 250);
  const summaryLines = doc.splitTextToSize(input.executiveSummary, 170);
  const boxHeight = Math.max(18, summaryLines.length * 5 + 10);
  doc.roundedRect(16, y, 178, boxHeight, 2, 2, "F");
  doc.setTextColor(8, 43, 89);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Résumé exécutif", 20, y + 6.5);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(30, 41, 59);
  doc.text(summaryLines, 20, y + 12.5);
  y += boxHeight + 8;

  // Tableau des indicateurs clés
  const m = input.metricsSnapshot ?? {};
  autoTable(doc, {
    startY: y,
    head: [["Indicateur institutionnel", "Valeur mesurée", "Source"]],
    body: [
      [
        "Communautés impliquées (dont actives)",
        `${m.totalCommunities ?? 0} (${m.activeCommunities ?? 0} actives)`,
        "Registre PostgreSQL",
      ],
      [
        "Événements sur la période (réalisés)",
        `${m.totalEvents ?? 0} (${m.completedEvents ?? 0} réalisés)`,
        "Suivi événements",
      ],
      [
        "Participations cumulées",
        String(m.cumulativeParticipants ?? 0),
        "Somme événements COMPLETED",
      ],
      [
        "Conventions actives suivies",
        String(m.activeConventions ?? 0),
        "Registre contractuel",
      ],
    ],
    theme: "grid",
    headStyles: { fillColor: [8, 43, 89], textColor: 255, fontSize: 9.5 },
    bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
    margin: { left: 16, right: 16 },
  });

  const tableEndY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? y + 40;
  y = tableEndY + 8;

  // Tableau des événements réalisés
  if (m.eventsSummary && m.eventsSummary.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [["Date", "Événement", "Communauté", "Type", "Participants"]],
      body: m.eventsSummary.map((evt) => [
        evt.date,
        evt.title,
        evt.community,
        evt.type,
        String(evt.participants),
      ]),
      theme: "striped",
      headStyles: { fillColor: [22, 78, 138], textColor: 255, fontSize: 9 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      margin: { left: 16, right: 16 },
    });
    const nextY =
      (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
        ?.finalY ?? y + 35;
    y = nextY + 8;
  }

  // Observations & Recommandations / Contenu Markdown nettoyé
  const cleanText = input.contentMarkdown
    .replace(/^#{1,3}\s+/gm, "")
    .replace(/\*\*/g, "")
    .trim();

  if (y > 240) {
    doc.addPage();
    y = 20;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(8, 43, 89);
  doc.text("Analyse, observations et recommandations", 16, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const contentLines = doc.splitTextToSize(cleanText.slice(0, 4500), 178);
  for (const line of contentLines) {
    if (y > 276) {
      doc.addPage();
      y = 20;
    }
    doc.text(line, 16, y);
    y += 4.5;
  }

  // Pied de page sur chaque page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(16, 285, 194, 285);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      "NEXORA — Plateforme de gestion des communautés (Hackathon Les Pros de la Tech)",
      16,
      290,
    );
    doc.text(`Page ${i} / ${pageCount}`, 194, 290, { align: "right" });
  }

  const arrayBuffer = doc.output("arraybuffer");
  return new Uint8Array(arrayBuffer);
}
