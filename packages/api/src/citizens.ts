import { hash } from "bcryptjs"
import { TRPCError } from "@trpc/server"
import { getDb, Prisma } from "@alerta/db"
import { citizenSexSchema } from "@alerta/shared"
import { z } from "zod"
import { protectedProcedure, publicProcedure, router } from "./trpc"
import { consumeRateLimit } from "./rate-limit"

const registrationSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.email().max(255),
  password: z.string().min(12).max(128),
})
const profileSchema = z.object({
  name: z.string().trim().min(2).max(160),
  lastName: z.string().trim().min(2).max(160),
  dni: z.string().regex(/^\d{6,10}$/, "El DNI debe tener entre 6 y 10 dígitos"),
  phone: z.string().trim().min(6).max(30),
  sex: citizenSexSchema,
  birthDate: z.iso.date(),
  residence: z.string().trim().min(3).max(200),
})

function requireCitizen(role: string): void {
  if (role !== "CITIZEN") throw new TRPCError({ code: "FORBIDDEN", message: "La ficha personal solo está disponible para cuentas ciudadanas" })
}

export const citizensRouter = router({
  profile: protectedProcedure.query(async ({ ctx }) => {
    requireCitizen(ctx.actor.role)
    return getDb().user.findUniqueOrThrow({
      where: { id: ctx.actor.id },
      select: { id: true, name: true, lastName: true, dni: true, phone: true, sex: true, birthDate: true, residence: true, email: true },
    })
  }),
  updateProfile: protectedProcedure.input(profileSchema).mutation(async ({ ctx, input }) => {
    requireCitizen(ctx.actor.role)
    const birthDate = new Date(`${input.birthDate}T00:00:00.000Z`)
    const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z")
    if (birthDate >= today || birthDate < new Date("1900-01-01T00:00:00.000Z")) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "La fecha de nacimiento debe ser anterior a hoy y posterior a 1900" })
    }
    try {
      return await getDb().user.update({
        where: { id: ctx.actor.id },
        data: { ...input, birthDate },
        select: { id: true, name: true, lastName: true, dni: true, phone: true, sex: true, birthDate: true, residence: true, email: true },
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new TRPCError({ code: "CONFLICT", message: "El DNI ya está registrado en otra cuenta", cause: error })
      }
      throw error
    }
  }),
  register: publicProcedure.input(registrationSchema).mutation(async ({ input }) => {
    const email = input.email.trim().toLowerCase()
    const globalLimit = await consumeRateLimit("registration-global", "all", 30, 60 * 60 * 1000)
    if (!globalLimit.allowed) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: `Se alcanzó el límite de registros. Probá nuevamente en ${Math.ceil(globalLimit.retryAfterSeconds / 60)} minutos` })
    const accountLimit = await consumeRateLimit("registration-email", email, 3, 60 * 60 * 1000)
    if (!accountLimit.allowed) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: `Demasiados intentos de registro para este email. Probá nuevamente en ${Math.ceil(accountLimit.retryAfterSeconds / 60)} minutos` })
    const passwordHash = await hash(input.password, 12)
    try {
      return await getDb().user.create({
        data: { name: input.name, email, passwordHash, role: "CITIZEN" },
        select: { id: true, name: true, email: true },
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new TRPCError({ code: "CONFLICT", message: `El email ${email} ya está registrado`, cause: error })
      }
      throw error
    }
  }),
})
