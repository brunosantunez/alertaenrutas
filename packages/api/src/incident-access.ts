import { TRPCError } from "@trpc/server"
import { getDb, Prisma } from "@alerta/db"
import { incidentKindsByProfile } from "@alerta/shared"
import type { Actor } from "./auth"

export function visibleIncidentWhere(actor: Actor): Prisma.IncidentWhereInput {
  if (actor.role === "SUPER_ADMIN") return {}
  if (actor.role === "CITIZEN") return { reportedById: actor.id }
  return {
    assignedOrganizationId: actor.organizationId,
    incidentType: { code: { in: [...incidentKindsByProfile[actor.profile]] } },
    district: { organizations: { some: { organizationId: actor.organizationId } } },
  }
}

export async function requireVisibleIncident(actor: Actor, incidentId: string) {
  const incident = await getDb().incident.findFirst({
    where: { id: incidentId, AND: visibleIncidentWhere(actor) },
    include: { incidentType: true },
  })
  if (!incident) {
    throw new TRPCError({ code: "NOT_FOUND", message: `Incident ${incidentId} is not available to this account` })
  }
  return incident
}
