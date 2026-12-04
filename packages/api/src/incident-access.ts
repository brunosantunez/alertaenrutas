import { TRPCError } from "@trpc/server"
import { getDb } from "@alerta/db"
import type { Actor } from "./auth"
import { visibleIncidentWhere } from "./incident-visibility"

export { visibleIncidentWhere } from "./incident-visibility"

export async function requireVisibleIncident(actor: Actor, incidentId: string) {
  const incident = await getDb().incident.findFirst({
    where: { id: incidentId, AND: visibleIncidentWhere(actor) },
    include: { incidentType: true },
  })
  if (!incident) {
    throw new TRPCError({ code: "NOT_FOUND", message: `La alerta ${incidentId} no está disponible para esta cuenta` })
  }
  return incident
}
