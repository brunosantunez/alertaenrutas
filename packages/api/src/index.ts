import { router } from "./trpc"
import { contactsRouter } from "./contacts"
import { usersRouter } from "./users"
import { organizationsRouter } from "./organizations"

export { authenticateUser, getActorById } from "./auth"
export type { Actor } from "./auth"
export type { ApiContext } from "./trpc"

export const appRouter = router({
  organizations: organizationsRouter,
  contacts: contactsRouter,
  users: usersRouter,
})

export type AppRouter = typeof appRouter
