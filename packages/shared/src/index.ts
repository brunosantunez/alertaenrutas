import { z } from "zod"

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
