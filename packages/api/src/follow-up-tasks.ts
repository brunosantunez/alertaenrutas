import { TRPCError } from "@trpc/server"
import { getDb } from "@alerta/db"
import { z } from "zod"
import { requireContactInOrganization, requireIncidentAssignedToOrganization, requireOpportunityInOrganization, requireOrganization } from "./crm-relations"
import { router, superAdminProcedure } from "./trpc"

const prioritySchema = z.enum(["ROUTINE", "HIGH", "URGENT"])
const statusSchema = z.enum(["OPEN", "DONE"])
const organizationIdSchema = z.object({ organizationId: z.uuid() })
const createTaskSchema = z.object({
  organizationId: z.uuid(),
  contactId: z.uuid().nullable(),
  opportunityId: z.uuid().nullable(),
  incidentId: z.uuid().nullable(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2, "Escribí al menos 2 caracteres o dejá el campo vacío.").max(2000).nullable(),
  priority: prioritySchema,
  dueAt: z.iso.datetime(),
})
const updateStatusSchema = z.object({
  organizationId: z.uuid(),
  id: z.uuid(),
  status: statusSchema,
})

export const followUpTasksRouter = router({
  list: superAdminProcedure.input(organizationIdSchema).query(async ({ input }) => {
    await requireOrganization(input.organizationId)
    return getDb().followUpTask.findMany({
      where: { organizationId: input.organizationId },
      include: {
        contact: { select: { id: true, name: true } },
        opportunity: { select: { id: true, title: true } },
        incident: { select: { id: true, number: true, title: true } },
        assignedTo: { select: { id: true, name: true } },
      },
      orderBy: [{ status: "asc" }, { dueAt: "asc" }],
    })
  }),
  create: superAdminProcedure.input(createTaskSchema).mutation(async ({ ctx, input }) => {
    await requireOrganization(input.organizationId)
    await requireContactInOrganization(input.contactId, input.organizationId)
    await requireOpportunityInOrganization(input.opportunityId, input.organizationId)
    await requireIncidentAssignedToOrganization(input.incidentId, input.organizationId)
    return getDb().followUpTask.create({
      data: {
        organizationId: input.organizationId,
        contactId: input.contactId,
        opportunityId: input.opportunityId,
        incidentId: input.incidentId,
        assignedToId: ctx.actor.id,
        title: input.title,
        description: input.description,
        priority: input.priority,
        dueAt: new Date(input.dueAt),
      },
    })
  }),
  updateStatus: superAdminProcedure.input(updateStatusSchema).mutation(async ({ input }) => {
    const result = await getDb().followUpTask.updateMany({
      where: { id: input.id, organizationId: input.organizationId },
      data: { status: input.status, completedAt: input.status === "DONE" ? new Date() : null },
    })
    if (result.count === 0) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: `No se encontró la tarea de seguimiento ${input.id} en el organismo ${input.organizationId}`,
      })
    }
    return getDb().followUpTask.findUniqueOrThrow({ where: { id: input.id } })
  }),
})
