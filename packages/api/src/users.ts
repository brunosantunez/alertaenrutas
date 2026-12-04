import { hash } from "bcryptjs"
import { TRPCError } from "@trpc/server"
import { getDb, Prisma } from "@alerta/db"
import { z } from "zod"
import { router, superAdminProcedure } from "./trpc"

const createUserSchema = z.object({
  organizationId: z.uuid(),
  name: z.string().trim().min(2).max(160),
  email: z.email().max(255),
  password: z.string().min(12).max(128),
})

export const usersRouter = router({
  create: superAdminProcedure.input(createUserSchema).mutation(async ({ input }) => {
    const organization = await getDb().organization.findUnique({
      where: { id: input.organizationId },
    })
    if (!organization) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: `No se encontró el organismo ${input.organizationId}`,
      })
    }
    if (!organization.profile) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: `El organismo ${organization.id} necesita un perfil operativo antes de agregar usuarios`,
      })
    }
    const email = input.email.trim().toLowerCase()
    const passwordHash = await hash(input.password, 12)
    try {
      return await getDb().user.create({
        data: {
          organizationId: organization.id,
          name: input.name,
          email,
          passwordHash,
          role: "ORGANIZATION_USER",
        },
        select: { id: true, name: true, email: true, active: true },
      })
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new TRPCError({
          code: "CONFLICT",
          message: `El email ${email} ya está asignado a un usuario`,
          cause: error,
        })
      }
      throw error
    }
  }),
})
