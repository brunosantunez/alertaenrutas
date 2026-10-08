import { getDb } from "@alerta/db"
import { z } from "zod"
import { router, superAdminProcedure } from "./trpc"

const contactInputSchema = z.object({
  organizationId: z.uuid(),
  name: z.string().trim().min(2).max(160),
  email: z.email().max(255).nullable(),
  phone: z.string().trim().max(40).nullable(),
  position: z.string().trim().max(120).nullable(),
})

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
})
