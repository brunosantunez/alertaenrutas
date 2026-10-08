import { hash } from "bcryptjs"
import { TRPCError } from "@trpc/server"
import { getDb, Prisma } from "@alerta/db"
import {
  operationalProfileSchema,
  organizationCategorySchema,
} from "@alerta/shared"
import { z } from "zod"
import { protectedProcedure, router, superAdminProcedure } from "./trpc"

const organizationIdSchema = z.object({ id: z.uuid() })
const firstUserSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.email().max(255),
  password: z.string().min(12).max(128),
})

const createOrganizationSchema = z.object({
  name: z.string().trim().min(2).max(160),
  category: organizationCategorySchema,
  profile: operationalProfileSchema,
  firstUser: firstUserSchema,
})

const updateOrganizationSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(2).max(160),
  category: organizationCategorySchema,
  profile: operationalProfileSchema,
})

function recordEmailConflict(error: unknown, email: string): never {
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    throw new TRPCError({
      code: "CONFLICT",
      message: `The email ${email} is already assigned to a user`,
      cause: error,
    })
  }
  throw error
}

export const organizationsRouter = router({
  list: superAdminProcedure.query(async () => {
    return getDb().organization.findMany({
      include: { _count: { select: { contacts: true, users: true } } },
      orderBy: { createdAt: "desc" },
    })
  }),
  get: protectedProcedure.input(organizationIdSchema).query(async ({ ctx, input }) => {
    if (
      ctx.actor.role !== "SUPER_ADMIN" &&
      ctx.actor.organizationId !== input.id
    ) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Organization access denied" })
    }
    const organization = await getDb().organization.findUnique({
      where: { id: input.id },
      include: { contacts: true, users: { select: { id: true, name: true, email: true, active: true } } },
    })
    if (!organization) {
      throw new TRPCError({ code: "NOT_FOUND", message: `Organization ${input.id} was not found` })
    }
    return organization
  }),
  create: superAdminProcedure.input(createOrganizationSchema).mutation(async ({ input }) => {
    const email = input.firstUser.email.trim().toLowerCase()
    const passwordHash = await hash(input.firstUser.password, 12)
    try {
      return await getDb().$transaction(async (tx) => {
        return tx.organization.create({
          data: {
            name: input.name,
            category: input.category,
            profile: input.profile,
            status: "ACTIVE",
            users: {
              create: {
                name: input.firstUser.name,
                email,
                passwordHash,
                role: "ORGANIZATION_USER",
              },
            },
          },
          include: { users: { select: { id: true, name: true, email: true, active: true } } },
        })
      })
    } catch (error) {
      recordEmailConflict(error, email)
    }
  }),
  update: superAdminProcedure.input(updateOrganizationSchema).mutation(async ({ input }) => {
    return getDb().organization.update({
      where: { id: input.id },
      data: { name: input.name, category: input.category, profile: input.profile },
    })
  }),
  suspend: superAdminProcedure.input(organizationIdSchema).mutation(async ({ input }) => {
    return getDb().organization.update({
      where: { id: input.id },
      data: { status: "SUSPENDED" },
    })
  }),
  reactivate: superAdminProcedure.input(organizationIdSchema).mutation(async ({ input }) => {
    const organization = await getDb().organization.findUnique({
      where: { id: input.id },
      include: { _count: { select: { users: true } } },
    })
    if (!organization) {
      throw new TRPCError({ code: "NOT_FOUND", message: `Organization ${input.id} was not found` })
    }
    if (organization.status !== "SUSPENDED" || !organization.profile || organization._count.users === 0) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: `Organization ${input.id} must be suspended and have a profile and user before reactivation`,
      })
    }
    return getDb().organization.update({
      where: { id: input.id },
      data: { status: "ACTIVE" },
    })
  }),
})
