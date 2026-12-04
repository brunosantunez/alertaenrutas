import { TRPCError } from "@trpc/server"
import { getDb, Prisma } from "@alerta/db"
import {
  clientPersonTypeSchema,
  incidentKindsByProfile,
  operationalProfileSchema,
  organizationCategorySchema,
  terminalIncidentStatuses,
} from "@alerta/shared"
import { z } from "zod"
import { protectedProcedure, router, superAdminProcedure } from "./trpc"

const organizationIdSchema = z.object({ id: z.uuid() })
const clientFieldsSchema = z.object({
  name: z.string().trim().min(2).max(160),
  legalName: z.string().trim().min(2).max(160),
  personType: clientPersonTypeSchema,
  taxId: z.string().regex(/^\d{11}$/, "El CUIT debe tener 11 dígitos, sin guiones ni espacios.").nullable(),
  email: z.email().max(255),
  phone: z.string().trim().min(6).max(30),
  address: z.string().trim().min(5).max(200),
  primaryDistrictId: z.uuid(),
  registeredOn: z.iso.date(),
  category: organizationCategorySchema,
})

const updateOrganizationSchema = clientFieldsSchema.extend({
  id: z.uuid(),
  profile: operationalProfileSchema.nullable(),
})
const setDistrictsSchema = z.object({ id: z.uuid(), districtIds: z.array(z.uuid()).max(100) })

async function requireActiveDistrict(districtId: string): Promise<void> {
  const district = await getDb().district.findUnique({ where: { id: districtId }, select: { active: true } })
  if (!district?.active) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "El distrito principal ya no está disponible. Elegí un distrito activo." })
  }
}

function recordTaxIdConflict(error: unknown, taxId: string | null): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    throw new TRPCError({
      code: "CONFLICT",
      message: `El CUIT ${taxId ?? "ingresado"} ya está asociado a otro cliente. Revisá el número o dejá el campo vacío.`,
      cause: error,
    })
  }
  throw error
}

export const organizationsRouter = router({
  list: superAdminProcedure.query(async () => {
    return getDb().organization.findMany({
      include: { primaryDistrict: { select: { id: true, name: true } }, crmOwner: { select: { id: true, name: true } }, districts: { select: { districtId: true } }, _count: { select: { contacts: true, users: true, districts: true } } },
      orderBy: { createdAt: "desc" },
    })
  }),
  get: protectedProcedure.input(organizationIdSchema).query(async ({ ctx, input }) => {
    if (
      ctx.actor.role !== "SUPER_ADMIN" &&
      ctx.actor.organizationId !== input.id
    ) {
      throw new TRPCError({ code: "FORBIDDEN", message: "No tenés acceso a este organismo" })
    }
    const organization = await getDb().organization.findUnique({
      where: { id: input.id },
      include: { primaryDistrict: { select: { id: true, name: true } }, crmOwner: { select: { id: true, name: true } }, contacts: true, districts: { select: { districtId: true } }, users: { select: { id: true, name: true, email: true, active: true } } },
    })
    if (!organization) {
      throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró el organismo ${input.id}` })
    }
    return organization
  }),
  create: superAdminProcedure.input(clientFieldsSchema).mutation(async ({ ctx, input }) => {
    await requireActiveDistrict(input.primaryDistrictId)
    try {
      return await getDb().organization.create({
        data: {
          name: input.name,
          legalName: input.legalName,
          personType: input.personType,
          taxId: input.taxId,
          email: input.email.trim().toLowerCase(),
          phone: input.phone,
          address: input.address,
          primaryDistrictId: input.primaryDistrictId,
          crmOwnerId: ctx.actor.id,
          registeredOn: new Date(`${input.registeredOn}T00:00:00.000Z`),
          category: input.category,
          status: "DRAFT",
        },
      })
    } catch (error) {
      recordTaxIdConflict(error, input.taxId)
    }
  }),
  update: superAdminProcedure.input(updateOrganizationSchema).mutation(async ({ input }) => {
    await requireActiveDistrict(input.primaryDistrictId)
    const existing = await getDb().organization.findUnique({ where: { id: input.id }, select: { status: true } })
    if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró el organismo ${input.id}` })
    if (existing.status === "ACTIVE" && input.profile === null) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "El acceso institucional está activo. Elegí un perfil operativo antes de guardar." })
    }
    const assignedIncidents = await getDb().incident.findMany({
      where: { assignedOrganizationId: input.id, status: { notIn: [...terminalIncidentStatuses] } },
      select: { number: true, incidentType: { select: { code: true } } },
    })
    const incompatible = assignedIncidents.find((incident) => input.profile === null || !incidentKindsByProfile[input.profile].includes(incident.incidentType.code))
    if (incompatible) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: `No podés cambiar el perfil mientras la alerta AR-${incompatible.number} siga activa. Cerrala o reasignala primero.`,
      })
    }
    try {
      return await getDb().organization.update({
        where: { id: input.id },
        data: {
          name: input.name,
          legalName: input.legalName,
          personType: input.personType,
          taxId: input.taxId,
          email: input.email.trim().toLowerCase(),
          phone: input.phone,
          address: input.address,
          primaryDistrictId: input.primaryDistrictId,
          registeredOn: new Date(`${input.registeredOn}T00:00:00.000Z`),
          category: input.category,
          profile: input.profile,
        },
      })
    } catch (error) {
      recordTaxIdConflict(error, input.taxId)
    }
  }),
  setDistricts: superAdminProcedure.input(setDistrictsSchema).mutation(async ({ input }) => {
    const districtIds = [...new Set(input.districtIds)]
    const [organization, districts, activeIncidents] = await Promise.all([
      getDb().organization.findUnique({ where: { id: input.id }, select: { id: true } }),
      getDb().district.findMany({ where: { id: { in: districtIds }, active: true }, select: { id: true } }),
      getDb().incident.findMany({ where: { assignedOrganizationId: input.id, status: { notIn: [...terminalIncidentStatuses] } }, select: { number: true, districtId: true } }),
    ])
    if (!organization) throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró el organismo ${input.id}` })
    if (districts.length !== districtIds.length) throw new TRPCError({ code: "BAD_REQUEST", message: "Uno o más distritos ya no están disponibles. Actualizá la lista y elegí distritos activos." })
    const uncovered = activeIncidents.find((incident) => !districtIds.includes(incident.districtId))
    if (uncovered) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `No podés quitar esta cobertura mientras la alerta AR-${uncovered.number} siga activa en ese distrito. Cerrala o reasignala primero.` })
    return getDb().$transaction(async (tx) => {
      await tx.organizationDistrict.deleteMany({ where: { organizationId: input.id } })
      await tx.organizationDistrict.createMany({ data: districtIds.map((districtId) => ({ organizationId: input.id, districtId })) })
      return tx.organization.findUniqueOrThrow({ where: { id: input.id }, include: { districts: true } })
    })
  }),
  suspend: superAdminProcedure.input(organizationIdSchema).mutation(async ({ input }) => {
    const result = await getDb().organization.updateMany({ where: { id: input.id, status: "ACTIVE" }, data: { status: "SUSPENDED" } })
    if (result.count !== 1) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `El organismo ${input.id} debe estar activo antes de suspenderlo` })
    return getDb().organization.findUniqueOrThrow({ where: { id: input.id } })
  }),
  reactivate: superAdminProcedure.input(organizationIdSchema).mutation(async ({ input }) => {
    const organization = await getDb().organization.findUnique({
      where: { id: input.id },
      include: { _count: { select: { users: true, districts: true } } },
    })
    if (!organization) {
      throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró el organismo ${input.id}` })
    }
    if ((organization.status !== "SUSPENDED" && organization.status !== "DRAFT") || !organization.profile || organization._count.users === 0 || organization._count.districts === 0) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: `El organismo ${input.id} debe ser un cliente en borrador o suspendido, tener un perfil, un usuario y cobertura distrital para activarse`,
      })
    }
    return getDb().organization.update({
      where: { id: input.id },
      data: { status: "ACTIVE" },
    })
  }),
})
