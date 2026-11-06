import { router } from "./trpc"
import { contactsRouter } from "./contacts"
import { usersRouter } from "./users"
import { organizationsRouter } from "./organizations"
import { interactionsRouter } from "./interactions"
import { opportunitiesRouter } from "./opportunities"
import { followUpTasksRouter } from "./follow-up-tasks"
import { incidentCatalogRouter } from "./incident-catalog"
import { incidentsRouter } from "./incidents"
import { citizensRouter } from "./citizens"

export { authenticateUser, getActorById } from "./auth"
export { consumeRateLimit, readLoginFailures, clearLoginFailures, lockLoginFailures } from "./rate-limit"
export type { Actor } from "./auth"
export type { ApiContext } from "./trpc"
export { requireVisibleIncident } from "./incident-access"

export const appRouter = router({
  organizations: organizationsRouter,
  contacts: contactsRouter,
  users: usersRouter,
  interactions: interactionsRouter,
  opportunities: opportunitiesRouter,
  followUpTasks: followUpTasksRouter,
  incidentCatalog: incidentCatalogRouter,
  incidents: incidentsRouter,
  citizens: citizensRouter,
})

export type AppRouter = typeof appRouter
