import { z } from "zod";

const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val === "" || val.startsWith("https://") || val.startsWith("http://"),
    "L'URL doit commencer par http:// ou https://",
  )
  .optional()
  .nullable();

export const createCommunitySchema = z.object({
  name: z.string().trim().min(2, "Nom requis (2 caractères min.)").max(120),
  description: z
    .string()
    .trim()
    .min(10, "Description requise (10 caractères min.)")
    .max(2000),
  domain: z.string().trim().min(2, "Domaine technologique requis").max(100),
  email: z.string().trim().email("Adresse email invalide"),
  phone: z.string().trim().max(40).optional().nullable(),
  website: safeUrlSchema,
  location: z.string().trim().min(2).max(160).default("Lomé, Togo"),
  responsibleName: z.string().trim().min(2, "Nom du responsable requis").max(120),
  responsibleEmail: z.string().trim().email("Email du responsable invalide"),
  status: z
    .enum(["EN_ATTENTE", "APPROUVEE", "REFUSEE", "ARCHIVEE"])
    .default("EN_ATTENTE"),
  isPublic: z.boolean().default(true),
  socialLinks: z
    .object({
      github: safeUrlSchema,
      linkedin: safeUrlSchema,
      x: safeUrlSchema,
    })
    .optional(),
  rejectionReason: z.string().trim().max(2000).optional().nullable(),
  adminUserId: z.string().trim().min(1).optional().nullable(),
});

export const updateCommunitySchema = createCommunitySchema.partial();

export const requestCommunitySchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2000),
  domain: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).optional().nullable(),
  website: safeUrlSchema,
  location: z.string().trim().min(2).max(160).default("Lomé, Togo"),
  responsibleName: z.string().trim().min(2).max(120),
  responsibleEmail: z.string().trim().email(),
});

export const reviewCommunitySchema = z.object({
  decision: z.enum(["APPROUVEE", "REFUSEE"]),
  rejectionReason: z.string().trim().max(2000).optional().nullable(),
  adminUserId: z.string().trim().min(1).optional().nullable(),
});

export const designateAdminSchema = z.object({
  adminUserId: z.string().trim().min(1),
});

export const joinCommunitySchema = z.object({
  message: z.string().trim().max(1000).optional().nullable(),
});

export const reviewMembershipSchema = z.object({
  decision: z.enum(["ACCEPTEE", "REFUSEE", "SUSPENDUE"]),
  canCreateEvents: z.boolean().optional(),
});

export const membershipCanCreateEventsSchema = z.object({
  canCreateEvents: z.boolean(),
});

export const attachOrphanEventSchema = z.object({
  communityId: z.string().trim().min(1).nullable(),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(3, "Titre requis (3 caractères min.)").max(180),
  description: z.string().trim().min(10, "Description requise").max(3000),
  communityId: z.string().trim().min(1, "Communauté organisatrice requise"),
  eventType: z.string().trim().min(2, "Type d'événement requis").max(80),
  location: z.string().trim().min(2, "Lieu requis").max(180),
  venueId: z.string().trim().min(1).optional().nullable(),
  roomId: z.string().trim().min(1).optional().nullable(),
  startDate: z.string().datetime({ offset: true }).or(z.string().min(8)),
  endDate: z.string().datetime({ offset: true }).or(z.string().min(8)),
  objectives: z.string().trim().min(5, "Objectifs requis").max(2000),
  program: z.string().trim().max(8000).optional().nullable(),
  participationConditions: z.string().trim().max(3000).optional().nullable(),
  capacity: z.coerce.number().int().min(1).max(50000).optional().nullable(),
  registrationDeadline: z
    .string()
    .datetime({ offset: true })
    .or(z.string().min(8))
    .optional()
    .nullable(),
  externalRegistrationUrl: safeUrlSchema,
  posterUrl: safeUrlSchema,
  contactName: z.string().trim().max(120).optional().nullable(),
  contactEmail: z
    .union([z.string().trim().email(), z.literal("")])
    .optional()
    .nullable(),
  contactPhone: z.string().trim().max(40).optional().nullable(),
  rejectionReason: z.string().trim().max(2000).optional().nullable(),
  moderationNote: z.string().trim().max(2000).optional().nullable(),
  results: z.string().trim().max(3000).optional().nullable(),
  difficulties: z.string().trim().max(2000).optional().nullable(),
  recommendations: z.string().trim().max(2000).optional().nullable(),
  participantCount: z.coerce.number().int().min(0).max(50000).default(0),
  uniqueParticipantCount: z.coerce
    .number()
    .int()
    .min(0)
    .max(50000)
    .optional()
    .nullable(),
  status: z
    .enum(["PROPOSE", "APPROVED", "REJECTED", "COMPLETED", "CANCELLED"])
    .default("PROPOSE"),
  visibility: z.enum(["PUBLIC", "PRIVATE"]).default("PUBLIC"),
  reportContent: z.string().trim().max(20000).optional().nullable(),
});

export const updateEventSchema = createEventSchema.partial();

export const addParticipantBatchSchema = z.object({
  eventId: z.string().trim().min(1),
  entries: z
    .array(
      z.object({
        participantReference: z.string().trim().max(80).optional().nullable(),
        ageRange: z
          .enum(["<18", "18-24", "25-34", "35-44", "45+", "NON_RENSEIGNE"])
          .optional()
          .nullable(),
        attendanceStatus: z
          .enum(["REGISTERED", "PRESENT", "ABSENT"])
          .default("PRESENT"),
      }),
    )
    .min(1)
    .max(200),
  syncEventCount: z.boolean().default(true),
});

export const createConventionSchema = z.object({
  reference: z
    .string()
    .trim()
    .min(3, "Référence contractuelle requise")
    .max(60),
  title: z.string().trim().min(3, "Intitulé requis").max(180),
  objective: z.string().trim().min(5, "Objet requis").max(1000),
  description: z.string().trim().min(10, "Description requise").max(3000),
  communityId: z.string().trim().min(1, "Communauté requise"),
  signatureDate: z.string().optional().nullable(),
  startDate: z.string().min(8, "Date de début requise"),
  endDate: z.string().min(8, "Date de fin requise"),
  status: z
    .enum(["DRAFT", "ACTIVE", "EXPIRING", "EXPIRED", "RENEWED", "TERMINATED"])
    .default("ACTIVE"),
  observations: z.string().trim().max(2000).optional().nullable(),
  isSharedWithCommunity: z.boolean().default(false),
});

export const updateConventionSchema = createConventionSchema.partial();

export const createReportSchema = z.object({
  title: z.string().trim().min(4).max(200),
  type: z.enum([
    "MONTHLY",
    "QUARTERLY",
    "ANNUAL",
    "COMMUNITY",
    "EVENT",
    "CUSTOM",
  ]),
  periodStart: z.string().min(8),
  periodEnd: z.string().min(8),
  communityId: z.string().optional().nullable(),
  eventId: z.string().optional().nullable(),
  observations: z.string().trim().max(3000).optional().nullable(),
  recommendations: z.string().trim().max(3000).optional().nullable(),
  useAI: z.boolean().default(false),
});

export const aiChatSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Posez une question d'au moins 3 caractères.")
    .max(1200, "Question trop longue (1200 caractères max)."),
  periodDays: z.coerce.number().int().min(7).max(730).default(180),
  communityId: z.string().optional().nullable(),
  model: z.string().trim().max(120).optional(),
});

export const aiEventReportSchema = z.object({
  eventId: z.string().trim().min(1),
  additionalNotes: z.string().trim().max(1500).optional(),
  model: z.string().trim().max(120).optional(),
});

export const aiImpactAnalysisSchema = z.object({
  periodDays: z.coerce.number().int().min(30).max(730).default(180),
  communityId: z.string().optional().nullable(),
  model: z.string().trim().max(120).optional(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE", "VISITEUR"]),
  communityId: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const consentSchema = z.object({
  consentType: z.string().trim().min(2).max(80),
  accepted: z.boolean(),
  policyVersion: z.string().trim().max(20).default("1.0"),
});

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}
