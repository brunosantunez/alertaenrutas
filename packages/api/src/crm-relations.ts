import { TRPCError } from "@trpc/server"
import { getDb } from "@alerta/db"

export async function requireOrganization(organizationId: string): Promise<{ name: string }> {
  const organization = await getDb().organization.findUnique({
    where: { id: organizationId },
    select: { name: true },
  })
  if (!organization) {
    throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró el organismo ${organizationId}` })
  }
  return organization
}

export async function requireContactInOrganization(
  contactId: string | null,
  organizationId: string,
): Promise<void> {
  if (contactId === null) return
  const contact = await getDb().contact.findUnique({
    where: { id: contactId },
    select: { organizationId: true, status: true },
  })
  if (!contact) {
    throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró el contacto ${contactId}` })
  }
  if (contact.organizationId !== organizationId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `El contacto ${contactId} no pertenece al organismo ${organizationId}`,
    })
  }
  if (contact.status !== "ACTIVE") {
    throw new TRPCError({ code: "PRECONDITION_FAILED", message: `El contacto ${contactId} está inactivo en el organismo ${organizationId}` })
  }
}

export async function requireOpportunityInOrganization(
  opportunityId: string | null,
  organizationId: string,
): Promise<void> {
  if (opportunityId === null) return
  const opportunity = await getDb().opportunity.findUnique({
    where: { id: opportunityId },
    select: { organizationId: true },
  })
  if (!opportunity) {
    throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró la oportunidad ${opportunityId}` })
  }
  if (opportunity.organizationId !== organizationId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `La oportunidad ${opportunityId} no pertenece al organismo ${organizationId}`,
    })
  }
}

export async function requireIncidentAssignedToOrganization(
  incidentId: string | null,
  organizationId: string,
): Promise<void> {
  if (incidentId === null) return
  const incident = await getDb().incident.findUnique({
    where: { id: incidentId },
    select: { assignedOrganizationId: true },
  })
  if (!incident) throw new TRPCError({ code: "NOT_FOUND", message: `No se encontró la alerta ${incidentId}` })
  if (incident.assignedOrganizationId !== organizationId) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `La alerta ${incidentId} no está asignada al organismo ${organizationId}` })
  }
}
