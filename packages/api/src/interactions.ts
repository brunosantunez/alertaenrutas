import { TRPCError } from "@trpc/server"
import { getDb } from "@alerta/db"
import { interactionStatusSchema } from "@alerta/shared"
import { z } from "zod"
import { requireContactInOrganization, requireOrganization } from "./crm-relations"
import { router, superAdminProcedure } from "./trpc"

const interactionTypeSchema = z.enum(["CALL", "EMAIL", "MEETING", "OTHER"])
const organizationIdSchema = z.object({ organizationId: z.uuid() })
const createInteractionSchema = z.object({
  organizationId: z.uuid(),
  contactId: z.uuid().nullable(),
  type: interactionTypeSchema,
  status: interactionStatusSchema,
  summary: z.string().trim().min(2).max(2000),
  outcome: z.string().trim().min(2, "Escribí al menos 2 caracteres o dejá el campo vacío.").max(2000).nullable(),
  nextContactAt: z.iso.datetime().nullable(),
})

export const interactionsRouter = router({
  list: superAdminProcedure.input(organizationIdSchema).query(async ({ input }) => {
    await requireOrganization(input.organizationId)
    return getDb().interaction.findMany({
      where: { organizationId: input.organizationId },
      include: { contact: { select: { id: true, name: true } }, recordedBy: { select: { id: true, name: true } } },
      orderBy: { occurredAt: "desc" },
    })
  }),
  create: superAdminProcedure.input(createInteractionSchema).mutation(async ({ ctx, input }) => {
    await requireOrganization(input.organizationId)
    await requireContactInOrganization(input.contactId, input.organizationId)
    return getDb().interaction.create({
      data: {
        organizationId: input.organizationId,
        contactId: input.contactId,
        recordedById: ctx.actor.id,
        type: input.type,
        status: input.status,
        summary: input.summary,
        outcome: input.outcome,
        nextContactAt: input.nextContactAt === null ? null : new Date(input.nextContactAt),
      },
    })
  }),
  updateStatus: superAdminProcedure.input(z.object({ organizationId: z.uuid(), id: z.uuid(), status: interactionStatusSchema })).mutation(async ({ input }) => {
    const result = await getDb().interaction.updateMany({ where: { id: input.id, organizationId: input.organizationId }, data: { status: input.status } })
    if (result.count !== 1) throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró la interacción ${input.id} en el organismo ${input.organizationId}` })
    return getDb().interaction.findUniqueOrThrow({ where: { id: input.id } })
  }),
})
