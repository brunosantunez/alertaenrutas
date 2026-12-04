import { z } from "zod"

export const registrationSchema = z.object({
  name: z.string().trim().min(2, "Escribí tu nombre con al menos 2 caracteres.").max(160, "El nombre es demasiado largo."),
  email: z.email("Ingresá un email válido, por ejemplo nombre@correo.com.").max(255, "El email es demasiado largo."),
  password: z.string().min(12, "La contraseña necesita al menos 12 caracteres.").max(128, "La contraseña admite hasta 128 caracteres."),
})

export const operationalProfiles = [
  "POLICE",
  "FIREFIGHTER",
  "RANGER",
  "ROADS",
] as const

export const operationalProfileSchema = z.enum(operationalProfiles)
export type OperationalProfile = z.infer<typeof operationalProfileSchema>

export const organizationCategories = [
  "POLICE",
  "FIRE_SERVICE",
  "ENVIRONMENT",
  "ROADS",
  "MUNICIPALITY",
  "CONCESSIONAIRE",
  "OTHER",
] as const

export const organizationCategorySchema = z.enum(organizationCategories)
export type OrganizationCategory = z.infer<typeof organizationCategorySchema>

export const organizationStatuses = ["DRAFT", "ACTIVE", "SUSPENDED"] as const
export const organizationStatusSchema = z.enum(organizationStatuses)
export type OrganizationStatus = z.infer<typeof organizationStatusSchema>

export const clientPersonTypes = ["NATURAL_PERSON", "LEGAL_ENTITY"] as const
export const clientPersonTypeSchema = z.enum(clientPersonTypes)
export type ClientPersonType = z.infer<typeof clientPersonTypeSchema>
export const clientPersonTypeLabels: Record<ClientPersonType, string> = {
  NATURAL_PERSON: "Persona humana",
  LEGAL_ENTITY: "Persona jurídica",
}

export const contactTypes = ["INSTITUTIONAL", "COMMERCIAL", "TECHNICAL", "OTHER"] as const
export const contactTypeSchema = z.enum(contactTypes)
export type ContactType = z.infer<typeof contactTypeSchema>
export const contactTypeLabels: Record<ContactType, string> = {
  INSTITUTIONAL: "Institucional",
  COMMERCIAL: "Comercial",
  TECHNICAL: "Técnico",
  OTHER: "Otro",
}

export const contactStatuses = ["ACTIVE", "INACTIVE"] as const
export const contactStatusSchema = z.enum(contactStatuses)
export type ContactStatus = z.infer<typeof contactStatusSchema>
export const contactStatusLabels: Record<ContactStatus, string> = {
  ACTIVE: "Activo",
  INACTIVE: "Inactivo",
}

export const citizenSexes = ["FEMALE", "MALE", "X", "UNDISCLOSED"] as const
export const citizenSexSchema = z.enum(citizenSexes)
export type CitizenSex = z.infer<typeof citizenSexSchema>
export const citizenSexLabels: Record<CitizenSex, string> = {
  FEMALE: "Femenino",
  MALE: "Masculino",
  X: "X",
  UNDISCLOSED: "Prefiero no responder",
}

export const interactionStatuses = ["OPEN", "CLOSED"] as const
export const interactionStatusSchema = z.enum(interactionStatuses)
export type InteractionStatus = z.infer<typeof interactionStatusSchema>
export const interactionStatusLabels: Record<InteractionStatus, string> = {
  OPEN: "Pendiente de seguimiento",
  CLOSED: "Cerrada",
}

export const profileLabels: Record<OperationalProfile, string> = {
  POLICE: "Policía",
  FIREFIGHTER: "Bomberos",
  RANGER: "Ambiente y guardaparques",
  ROADS: "Vialidad",
}

export const categoryLabels: Record<OrganizationCategory, string> = {
  POLICE: "Policía",
  FIRE_SERVICE: "Bomberos",
  ENVIRONMENT: "Ambiente o área protegida",
  ROADS: "Vialidad",
  MUNICIPALITY: "Municipio",
  CONCESSIONAIRE: "Concesionario",
  OTHER: "Otro organismo",
}

export const incidentKinds = ["ACCIDENT", "ANIMAL_ON_ROAD", "OBSTRUCTION", "FIRE", "PROTECTED_FAUNA", "INFRASTRUCTURE"] as const
export const incidentKindSchema = z.enum(incidentKinds)
export type IncidentKind = z.infer<typeof incidentKindSchema>

export const incidentKindLabels: Record<IncidentKind, string> = {
  ACCIDENT: "Accidente",
  ANIMAL_ON_ROAD: "Animal en calzada",
  OBSTRUCTION: "Obstáculo",
  FIRE: "Incendio",
  PROTECTED_FAUNA: "Fauna protegida",
  INFRASTRUCTURE: "Infraestructura",
}

export const incidentKindsByProfile: Record<OperationalProfile, readonly IncidentKind[]> = {
  POLICE: ["ACCIDENT", "ANIMAL_ON_ROAD", "OBSTRUCTION"],
  FIREFIGHTER: ["ACCIDENT", "FIRE"],
  RANGER: ["ANIMAL_ON_ROAD", "FIRE", "PROTECTED_FAUNA"],
  ROADS: ["OBSTRUCTION", "INFRASTRUCTURE"],
}

export const incidentStatuses = ["PENDING", "REVIEWING", "IN_PROGRESS", "RESOLVED", "DISMISSED", "DUPLICATE"] as const
export const incidentStatusSchema = z.enum(incidentStatuses)
export type IncidentStatus = z.infer<typeof incidentStatusSchema>
export const incidentStatusLabels: Record<IncidentStatus, string> = {
  PENDING: "Pendiente",
  REVIEWING: "En revisión",
  IN_PROGRESS: "En atención",
  RESOLVED: "Resuelta",
  DISMISSED: "Descartada",
  DUPLICATE: "Duplicada",
}

export const terminalIncidentStatuses: readonly IncidentStatus[] = ["RESOLVED", "DISMISSED", "DUPLICATE"]
const nextIncidentStatuses: Record<IncidentStatus, readonly IncidentStatus[]> = {
  PENDING: ["REVIEWING"],
  REVIEWING: ["IN_PROGRESS"],
  IN_PROGRESS: ["RESOLVED"],
  RESOLVED: [],
  DISMISSED: [],
  DUPLICATE: [],
}

export function canTransitionIncidentStatus(from: IncidentStatus, to: IncidentStatus): boolean {
  return nextIncidentStatuses[from].includes(to)
}

export function isTerminalIncidentStatus(status: IncidentStatus): boolean {
  return terminalIncidentStatuses.includes(status)
}

export const incidentSeverities = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const
export const incidentSeveritySchema = z.enum(incidentSeverities)
export type IncidentSeverity = z.infer<typeof incidentSeveritySchema>
export const incidentSeverityLabels: Record<IncidentSeverity, string> = {
  LOW: "Baja",
  MEDIUM: "Media",
  HIGH: "Alta",
  CRITICAL: "Crítica",
}
