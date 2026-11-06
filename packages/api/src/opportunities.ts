import { TRPCError } from "@trpc/server"
import { getDb } from "@alerta/db"
import { z } from "zod"
import { requireContactInOrganization, requireOrganization } from "./crm-relations"
import { notifyOpportunityCreated, readOpportunityWebhookConfig } from "./opportunity-notification"
import { router, superAdminProcedure } from "./trpc"

const stageSchema = z.enum(["OPEN", "IN_PROGRESS", "WON", "LOST"])
const organizationIdSchema = z.object({ organizationId: z.uuid() })
const createOpportunitySchema = z.object({
  organizationId: z.uuid(),
  contactId: z.uuid().nullable(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(2, "Escribí al menos 2 caracteres o dejá el campo vacío.").max(2000).nullable(),
  estimatedAmount: z.string().regex(/^\d{1,10}(\.\d{1,2})?$/).nullable(),
  currencyCode: z.string().regex(/^[A-Z]{3}$/).nullable(),
  probability: z.number().int().min(0).max(100).nullable(),
  expectedCloseOn: z.iso.date().nullable(),
}).refine((input) => (input.estimatedAmount === null) === (input.currencyCode === null), {
  message: "Amount and currency must be supplied together",
  path: ["currencyCode"],
})
const updateStageSchema = z.object({
  organizationId: z.uuid(),
  id: z.uuid(),
  stage: stageSchema,
})

export const opportunitiesRouter = router({
  list: superAdminProcedure.input(organizationIdSchema).query(async ({ input }) => {
    await requireOrganization(input.organizationId)
    return getDb().opportunity.findMany({
      where: { organizationId: input.organizationId },
      include: { contact: { select: { id: true, name: true } }, owner: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    })
  }),
  create: superAdminProcedure.input(createOpportunitySchema).mutation(async ({ ctx, input }) => {
    const organization = await requireOrganization(input.organizationId)
    await requireContactInOrganization(input.contactId, input.organizationId)
    const webhook = readOpportunityWebhookConfig()
    const opportunity = await getDb().opportunity.create({
      data: {
        organizationId: input.organizationId,
        contactId: input.contactId,
        ownerId: ctx.actor.id,
        title: input.title,
        description: input.description,
        estimatedAmount: input.estimatedAmount,
        currencyCode: input.currencyCode,
        probability: input.probability,
        expectedCloseOn: input.expectedCloseOn === null ? null : new Date(`${input.expectedCloseOn}T00:00:00.000Z`),
      },
    })
    if (webhook) {
      ctx.afterResponse(() => notifyOpportunityCreated(webhook, {
        opportunityId: opportunity.id,
        nombreCliente: organization.name,
        emailCliente: webhook.recipientEmail,
        tituloOportunidad: opportunity.title,
      }))
    }
    return opportunity
  }),
  updateStage: superAdminProcedure.input(updateStageSchema).mutation(async ({ input }) => {
    const result = await getDb().opportunity.updateMany({
      where: { id: input.id, organizationId: input.organizationId },
      data: { stage: input.stage },
    })
    if (result.count === 0) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: `Opportunity ${input.id} was not found in organization ${input.organizationId}`,
      })
    }
    return getDb().opportunity.findUniqueOrThrow({ where: { id: input.id } })
  }),
})
