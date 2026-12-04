import { incidentKindsByProfile } from "@alerta/shared"
import type { Actor } from "./auth"
import type { Prisma } from "@alerta/db"

export function visibleIncidentWhere(actor: Actor): Prisma.IncidentWhereInput {
  if (actor.role === "SUPER_ADMIN") return {}
  if (actor.role === "CITIZEN") return { reportedById: actor.id }
  return {
    assignedOrganizationId: actor.organizationId,
    incidentType: { code: { in: [...incidentKindsByProfile[actor.profile]] } },
    district: { organizations: { some: { organizationId: actor.organizationId } } },
  }
}
