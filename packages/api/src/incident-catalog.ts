import { TRPCError } from "@trpc/server"
import { getDb, Prisma } from "@alerta/db"
import { incidentKindsByProfile } from "@alerta/shared"
import { z } from "zod"
import { protectedProcedure, router, superAdminProcedure } from "./trpc"

export const incidentCatalogRouter = router({
  districts: protectedProcedure.query(async () =>
    getDb().district.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ),
  types: protectedProcedure.query(async ({ ctx }) =>
    getDb().incidentType.findMany({
      where: {
        active: true,
        code: ctx.actor.role === "ORGANIZATION_USER" ? { in: [...incidentKindsByProfile[ctx.actor.profile]] } : undefined,
      },
      orderBy: { name: "asc" },
    }),
  ),
  createDistrict: superAdminProcedure.input(z.object({
    name: z.string().trim().min(2).max(120),
    province: z.string().trim().min(2).max(100),
    description: z.string().trim().max(2000).nullable(),
  })).mutation(async ({ input }) => {
    try {
      return await getDb().district.create({ data: input })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new TRPCError({ code: "CONFLICT", message: `Ya existe un distrito llamado "${input.name}". Elegí otro nombre.`, cause: error })
      }
      throw error
    }
  }),
  updateDistrict: superAdminProcedure.input(z.object({
    id: z.uuid(),
    name: z.string().trim().min(2).max(120),
    province: z.string().trim().min(2).max(100),
    description: z.string().trim().max(2000).nullable(),
  })).mutation(async ({ input }) => {
    const { id, ...data } = input
    try {
      return await getDb().district.update({ where: { id }, data })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new TRPCError({ code: "CONFLICT", message: `Ya existe un distrito llamado "${input.name}". Elegí otro nombre.`, cause: error })
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new TRPCError({ code: "NOT_FOUND", message: "No se encontró el distrito que querés editar.", cause: error })
      }
      throw error
    }
  }),
})
