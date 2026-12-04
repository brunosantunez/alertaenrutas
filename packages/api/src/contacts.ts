import { TRPCError } from "@trpc/server"
import { getDb } from "@alerta/db"
import { contactStatusSchema, contactTypeSchema } from "@alerta/shared"
import { z } from "zod"
import { router, superAdminProcedure } from "./trpc"

const contactInputSchema = z.object({
  organizationId: z.uuid(),
  name: z.string().trim().min(2).max(160),
  lastName: z.string().trim().min(2).max(160),
  email: z.email().max(255).nullable(),
  phone: z.string().trim().max(40).nullable(),
  position: z.string().trim().max(120).nullable(),
  type: contactTypeSchema,
})
const updateContactSchema = contactInputSchema.extend({ id: z.uuid(), status: contactStatusSchema })

export const contactsRouter = router({
  list: superAdminProcedure
    .input(z.object({ organizationId: z.uuid() }))
    .query(async ({ input }) =>
      getDb().contact.findMany({
        where: { organizationId: input.organizationId },
        orderBy: { name: "asc" },
      }),
    ),
  create: superAdminProcedure.input(contactInputSchema).mutation(async ({ input }) =>
    getDb().contact.create({ data: input }),
  ),
  update: superAdminProcedure.input(updateContactSchema).mutation(async ({ input }) => {
    const { id, organizationId, ...data } = input
    const result = await getDb().contact.updateMany({ where: { id, organizationId }, data })
    if (result.count !== 1) throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró el contacto ${id} en el organismo ${organizationId}` })
    return getDb().contact.findUniqueOrThrow({ where: { id } })
  }),
  setStatus: superAdminProcedure.input(z.object({ organizationId: z.uuid(), id: z.uuid(), status: contactStatusSchema })).mutation(async ({ input }) => {
    const result = await getDb().contact.updateMany({ where: { id: input.id, organizationId: input.organizationId }, data: { status: input.status } })
    if (result.count !== 1) throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró el contacto ${input.id} en el organismo ${input.organizationId}` })
    return getDb().contact.findUniqueOrThrow({ where: { id: input.id } })
  }),
})
