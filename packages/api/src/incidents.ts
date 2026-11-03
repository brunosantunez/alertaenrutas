import { TRPCError } from "@trpc/server"
import { getDb, Prisma } from "@alerta/db"
import { incidentKindsByProfile, incidentSeveritySchema, incidentStatusSchema, isTerminalIncidentStatus, terminalIncidentStatuses } from "@alerta/shared"
import { z } from "zod"
import { requireVisibleIncident, visibleIncidentWhere } from "./incident-access"
import { protectedProcedure, router, superAdminProcedure } from "./trpc"
import { consumeRateLimit } from "./rate-limit"

const incidentIdSchema = z.object({ id: z.uuid() })
const listSchema = z.object({
  districtId: z.uuid().optional(),
  incidentTypeId: z.uuid().optional(),
  assignedOrganizationId: z.uuid().optional(),
  status: incidentStatusSchema.optional(),
  severity: incidentSeveritySchema.optional(),
  search: z.string().trim().max(160).optional(),
  cursor: z.object({ createdAt: z.iso.datetime(), id: z.uuid() }).optional(),
  limit: z.number().int().min(1).max(100).default(30),
})
const mapSchema = listSchema.omit({ cursor: true, limit: true }).extend({
  bounds: z.object({ south: z.number().min(-90).max(90), north: z.number().min(-90).max(90), west: z.number().min(-180).max(180), east: z.number().min(-180).max(180) }).refine((bounds) => bounds.south < bounds.north && bounds.west < bounds.east, "Invalid map bounds"),
})

function incidentFilters(input: z.infer<typeof mapSchema> | z.infer<typeof listSchema>): Prisma.IncidentWhereInput {
  return {
    districtId: input.districtId,
    incidentTypeId: input.incidentTypeId,
    assignedOrganizationId: input.assignedOrganizationId,
    status: input.status,
    severity: input.severity,
    OR: input.search ? [
      { title: { contains: input.search, mode: "insensitive" } },
      { location: { contains: input.search, mode: "insensitive" } },
      { route: { contains: input.search, mode: "insensitive" } },
      { description: { contains: input.search, mode: "insensitive" } },
    ] : undefined,
  }
}
const createSchema = z.object({
  districtId: z.uuid(),
  incidentTypeId: z.uuid(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(4000),
  location: z.string().trim().min(3).max(255),
  route: z.string().trim().min(2).max(50).nullable(),
  kilometer: z.string().regex(/^\d{1,6}(\.\d{1,2})?$/, "Kilometer must be a non-negative number with at most two decimals").nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  severity: incidentSeveritySchema,
}).refine((input) => input.kilometer === null || input.route !== null, {
  message: "Indicá la ruta para guardar el kilómetro",
  path: ["route"],
}).refine((input) => (input.latitude === null) === (input.longitude === null), {
  message: "Completá ambas coordenadas o quitá las dos",
  path: ["latitude"],
})
const assignSchema = z.object({
  id: z.uuid(),
  organizationId: z.uuid(),
  note: z.string().trim().min(2).max(1000).nullable(),
})
const statusSchema = z.object({
  id: z.uuid(),
  status: incidentStatusSchema,
  note: z.string().trim().min(2).max(1000).nullable(),
})
const dispositionSchema = z.object({
  id: z.uuid(),
  status: z.enum(["DISMISSED", "DUPLICATE"]),
  publicReason: z.string().trim().min(5).max(500),
  duplicateOfId: z.uuid().nullable(),
  note: z.string().trim().min(2).max(1000).nullable(),
}).refine((input) => (input.status === "DUPLICATE") === (input.duplicateOfId !== null), {
  message: "Seleccioná el reporte original para marcarlo como duplicado",
  path: ["duplicateOfId"],
})

const nextStatuses = {
  PENDING: ["REVIEWING"],
  REVIEWING: ["IN_PROGRESS"],
  IN_PROGRESS: ["RESOLVED"],
  RESOLVED: [],
  DISMISSED: [],
  DUPLICATE: [],
} as const

export const incidentsRouter = router({
  list: protectedProcedure.input(listSchema).query(async ({ ctx, input }) => {
    const incidents = await getDb().incident.findMany({
      where: { AND: [visibleIncidentWhere(ctx.actor), incidentFilters(input), ...(input.cursor ? [{ OR: [{ createdAt: { lt: new Date(input.cursor.createdAt) } }, { createdAt: new Date(input.cursor.createdAt), id: { lt: input.cursor.id } }] }] : [])] },
      include: {
        district: { select: { id: true, name: true } },
        incidentType: { select: { id: true, code: true, name: true } },
        assignedOrganization: { select: { id: true, name: true } },
        assignedUser: { select: { id: true, name: true } },
        _count: { select: { photos: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: input.limit + 1,
    })
    const items = incidents.slice(0, input.limit)
    const last = items.at(-1)
    return {
      items: ctx.actor.role === "CITIZEN" ? items.map((incident) => ({ ...incident, assignedUser: null })) : items,
      nextCursor: incidents.length > input.limit && last ? { createdAt: last.createdAt.toISOString(), id: last.id } : null,
    }
  }),
  summary: protectedProcedure.query(async ({ ctx }) => {
    const visible = visibleIncidentWhere(ctx.actor)
    const [active, inProgress, assigned, total] = await Promise.all([
      getDb().incident.count({ where: { AND: [visible, { status: { notIn: [...terminalIncidentStatuses] } }] } }),
      getDb().incident.count({ where: { AND: [visible, { status: "IN_PROGRESS" }] } }),
      getDb().incident.count({ where: { AND: [visible, { assignedOrganizationId: { not: null }, status: { notIn: [...terminalIncidentStatuses] } }] } }),
      getDb().incident.count({ where: visible }),
    ])
    return { active, inProgress, assigned, total }
  }),
  dispatchQueue: superAdminProcedure.input(listSchema.omit({ cursor: true }).extend({ limit: z.number().int().min(1).max(50).default(12) })).query(async ({ input }) => {
    const where: Prisma.IncidentWhereInput = { AND: [incidentFilters(input), { status: "PENDING", assignedOrganizationId: null }] }
    const [items, total] = await Promise.all([
      getDb().incident.findMany({ where, include: { district: { select: { name: true } } }, orderBy: [{ severity: "desc" }, { createdAt: "asc" }, { id: "asc" }], take: input.limit }),
      getDb().incident.count({ where }),
    ])
    return { items, total }
  }),
  mapPoints: protectedProcedure.input(mapSchema).query(async ({ ctx, input }) => {
    const incidents = await getDb().incident.findMany({
      where: { AND: [visibleIncidentWhere(ctx.actor), incidentFilters(input), { latitude: { gte: input.bounds.south, lte: input.bounds.north }, longitude: { gte: input.bounds.west, lte: input.bounds.east } }] },
      select: { id: true, latitude: true, longitude: true, title: true, number: true, status: true, severity: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 201,
    })
    return { points: incidents.slice(0, 200), truncated: incidents.length > 200 }
  }),
  get: protectedProcedure.input(incidentIdSchema).query(async ({ ctx, input }) => {
    const incident = await getDb().incident.findFirst({
      where: { id: input.id, AND: visibleIncidentWhere(ctx.actor) },
      include: {
        district: true,
        incidentType: true,
        assignedOrganization: { select: { id: true, name: true } },
        assignedUser: { select: { id: true, name: true } },
        duplicateOf: { select: { id: true, number: true } },
        photos: { select: { id: true, originalName: true, description: true, createdAt: true } },
        assignments: {
          include: { organization: { select: { name: true } }, assignedUser: { select: { name: true } }, assignedBy: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
        statusHistory: { include: { changedBy: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      },
    })
    if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: `Incident ${input.id} is not available to this account` })
    if (ctx.actor.role !== "CITIZEN") return incident
    return {
      ...incident,
      assignedUser: null,
      assignments: [],
      statusHistory: incident.statusHistory.map((entry) => ({ ...entry, note: null, changedBy: { name: "Equipo de atención" } })),
    }
  }),
  create: protectedProcedure.input(createSchema).mutation(async ({ ctx, input }) => {
    if (ctx.actor.role === "ORGANIZATION_USER") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only citizens and the super admin can report incidents" })
    }
    if (ctx.actor.role === "CITIZEN" && !ctx.actor.profileComplete) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Completá tus datos personales en Mi perfil antes de enviar un reporte" })
    }
    const limit = await consumeRateLimit("incident-report", ctx.actor.id, 5, 60 * 60 * 1000)
    if (!limit.allowed) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: `Alcanzaste el límite de 5 reportes por hora. Probá nuevamente en ${Math.ceil(limit.retryAfterSeconds / 60)} minutos` })
    const [district, incidentType] = await Promise.all([
      getDb().district.findUnique({ where: { id: input.districtId } }),
      getDb().incidentType.findUnique({ where: { id: input.incidentTypeId } }),
    ])
    if (!district?.active) throw new TRPCError({ code: "BAD_REQUEST", message: "El distrito seleccionado ya no está disponible. Elegí otro." })
    if (!incidentType?.active) throw new TRPCError({ code: "BAD_REQUEST", message: "El tipo de incidente seleccionado ya no está disponible. Elegí otro." })
    return getDb().$transaction(async (tx) => {
      const incident = await tx.incident.create({
        data: { ...input, reportedById: ctx.actor.id },
      })
      await tx.incidentStatusHistory.create({
        data: { incidentId: incident.id, changedById: ctx.actor.id, fromStatus: null, toStatus: "PENDING" },
      })
      return incident
    })
  }),
  assign: superAdminProcedure.input(assignSchema).mutation(async ({ ctx, input }) => {
    const [incident, organization] = await Promise.all([
      getDb().incident.findUnique({ where: { id: input.id }, include: { incidentType: true } }),
      getDb().organization.findUnique({ where: { id: input.organizationId }, include: { districts: { select: { districtId: true } } } }),
    ])
    if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: `Incident ${input.id} was not found` })
    if (!organization || organization.status !== "ACTIVE" || !organization.profile) {
      throw new TRPCError({ code: "BAD_REQUEST", message: `Organization ${input.organizationId} must be active with a profile` })
    }
    if (!incidentKindsByProfile[organization.profile].includes(incident.incidentType.code)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: `Organization ${input.organizationId} cannot handle ${incident.incidentType.code}` })
    }
    if (!organization.districts.some((coverage) => coverage.districtId === incident.districtId)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: `Organization ${input.organizationId} does not cover district ${incident.districtId}` })
    }
    if (isTerminalIncidentStatus(incident.status)) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `Incident ${input.id} is closed` })
    return getDb().$transaction(async (tx) => {
      const result = await tx.incident.updateMany({
        where: { id: incident.id, revision: incident.revision, status: { notIn: [...terminalIncidentStatuses] } },
        data: { assignedOrganizationId: organization.id, assignedUserId: null, revision: { increment: 1 } },
      })
      if (result.count !== 1) throw new TRPCError({ code: "CONFLICT", message: `Incident ${input.id} changed while assigning an organization` })
      await tx.incidentAssignment.create({
        data: { incidentId: incident.id, organizationId: organization.id, assignedUserId: null, assignedById: ctx.actor.id, note: input.note },
      })
      return tx.incident.findUniqueOrThrow({ where: { id: input.id } })
    })
  }),
  claim: protectedProcedure.input(incidentIdSchema).mutation(async ({ ctx, input }) => {
    if (ctx.actor.role !== "ORGANIZATION_USER") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only organization users can claim incidents" })
    }
    const incident = await requireVisibleIncident(ctx.actor, input.id)
    if (isTerminalIncidentStatus(incident.status)) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `Incident ${input.id} is closed` })
    if (incident.assignedUserId && incident.assignedUserId !== ctx.actor.id) {
      throw new TRPCError({ code: "FORBIDDEN", message: `Incident ${input.id} is assigned to another user` })
    }
    const organizationId = ctx.actor.organizationId
    return getDb().$transaction(async (tx) => {
      const result = await tx.incident.updateMany({
        where: { id: input.id, revision: incident.revision, assignedOrganizationId: organizationId, assignedUserId: null, status: { notIn: [...terminalIncidentStatuses] } },
        data: { assignedUserId: ctx.actor.id, revision: { increment: 1 } },
      })
      if (result.count !== 1) throw new TRPCError({ code: "CONFLICT", message: `Incident ${input.id} changed while claiming its assignment` })
      await tx.incidentAssignment.create({
        data: { incidentId: input.id, organizationId, assignedUserId: ctx.actor.id, assignedById: ctx.actor.id },
      })
      return tx.incident.findUniqueOrThrow({ where: { id: input.id } })
    })
  }),
  updateStatus: protectedProcedure.input(statusSchema).mutation(async ({ ctx, input }) => {
    if (ctx.actor.role === "CITIZEN") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Citizens cannot change incident status" })
    }
    const incident = await requireVisibleIncident(ctx.actor, input.id)
    if (!(nextStatuses[incident.status] as readonly string[]).includes(input.status)) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: `Incident ${input.id} cannot move from ${incident.status} to ${input.status}` })
    }
    if (ctx.actor.role === "ORGANIZATION_USER" && incident.assignedUserId !== ctx.actor.id) {
      throw new TRPCError({ code: "FORBIDDEN", message: `Tomá la asignación de AR-${incident.number} antes de avanzar su estado` })
    }
    if (ctx.actor.role === "ORGANIZATION_USER") {
      const claim = await getDb().incidentAssignment.findFirst({ where: { incidentId: input.id, organizationId: ctx.actor.organizationId, assignedUserId: ctx.actor.id, assignedById: ctx.actor.id }, orderBy: { createdAt: "desc" } })
      if (!claim) throw new TRPCError({ code: "FORBIDDEN", message: `La asignación de AR-${incident.number} debe ser tomada por vos antes de cambiar el estado` })
    }
    return getDb().$transaction(async (tx) => {
      const updated = await tx.incident.updateMany({
        where: { id: input.id, revision: incident.revision, status: incident.status, assignedOrganizationId: incident.assignedOrganizationId, assignedUserId: incident.assignedUserId, AND: visibleIncidentWhere(ctx.actor) },
        data: { status: input.status, revision: { increment: 1 } },
      })
      if (updated.count !== 1) {
        throw new TRPCError({ code: "CONFLICT", message: `Incident ${input.id} changed while updating its status` })
      }
      await tx.incidentStatusHistory.create({
        data: { incidentId: input.id, changedById: ctx.actor.id, fromStatus: incident.status, toStatus: input.status, note: input.note },
      })
      return tx.incident.findUniqueOrThrow({ where: { id: input.id } })
    })
  }),
  dispose: superAdminProcedure.input(dispositionSchema).mutation(async ({ ctx, input }) => {
    const incident = await getDb().incident.findUnique({ where: { id: input.id } })
    if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: `Incident ${input.id} was not found` })
    if (isTerminalIncidentStatus(incident.status)) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `Incident AR-${incident.number} is already closed` })
    if (input.duplicateOfId === input.id) throw new TRPCError({ code: "BAD_REQUEST", message: "El reporte original debe ser distinto del duplicado" })
    if (input.duplicateOfId) {
      const original = await getDb().incident.findUnique({ where: { id: input.duplicateOfId }, select: { id: true, status: true, districtId: true, number: true } })
      if (!original || original.status === "DUPLICATE" || original.status === "DISMISSED" || original.districtId !== incident.districtId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "El reporte original debe existir, corresponder al mismo distrito y no estar descartado ni duplicado" })
      }
    }
    const existingDuplicates = await getDb().incident.count({ where: { duplicateOfId: input.id } })
    if (existingDuplicates > 0) throw new TRPCError({ code: "PRECONDITION_FAILED", message: `AR-${incident.number} tiene duplicados asociados y debe permanecer como reporte original` })
    return getDb().$transaction(async (tx) => {
      const updated = await tx.incident.updateMany({
        where: { id: input.id, revision: incident.revision, status: incident.status, assignedOrganizationId: incident.assignedOrganizationId, assignedUserId: incident.assignedUserId },
        data: { status: input.status, publicReason: input.publicReason, duplicateOfId: input.duplicateOfId, revision: { increment: 1 } },
      })
      if (updated.count !== 1) throw new TRPCError({ code: "CONFLICT", message: `AR-${incident.number} cambió durante el cierre; recargá la ficha` })
      await tx.incidentStatusHistory.create({ data: { incidentId: input.id, changedById: ctx.actor.id, fromStatus: incident.status, toStatus: input.status, note: input.note } })
      return tx.incident.findUniqueOrThrow({ where: { id: input.id } })
    })
  }),
})
