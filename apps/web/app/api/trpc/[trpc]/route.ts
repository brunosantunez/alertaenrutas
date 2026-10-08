import { fetchRequestHandler } from "@trpc/server/adapters/fetch"
import { appRouter } from "@alerta/api"
import { getCurrentActor } from "@/lib/current-actor"

async function handleRequest(request: Request): Promise<Response> {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: async () => ({ actor: await getCurrentActor() }),
  })
}

export { handleRequest as GET, handleRequest as POST }
