import { initTRPC, TRPCError } from "@trpc/server"
import type { Actor } from "./auth"

export type ApiContext = { actor: Actor | null; afterResponse: (task: () => Promise<void>) => void }

const t = initTRPC.context<ApiContext>().create()

export const router = t.router
export const publicProcedure = t.procedure
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.actor) throw new TRPCError({ code: "UNAUTHORIZED", message: "Iniciá sesión para continuar" })
  return next({ ctx: { actor: ctx.actor } })
})
export const superAdminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.actor.role !== "SUPER_ADMIN") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Se requiere una cuenta de superadministración" })
  }
  return next({ ctx: { actor: ctx.actor } })
})
