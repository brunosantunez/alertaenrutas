import assert from "node:assert/strict"
import test from "node:test"
import { canTransitionIncidentStatus, incidentSeveritySchema, incidentStatusSchema } from "../packages/shared/src/index.ts"
import { visibleIncidentWhere } from "../packages/api/src/incident-visibility.ts"

test("los incidentes solo avanzan por las transiciones permitidas", () => {
  assert.equal(canTransitionIncidentStatus("PENDING", "REVIEWING"), true)
  assert.equal(canTransitionIncidentStatus("REVIEWING", "IN_PROGRESS"), true)
  assert.equal(canTransitionIncidentStatus("IN_PROGRESS", "RESOLVED"), true)
  assert.equal(canTransitionIncidentStatus("RESOLVED", "PENDING"), false)
  assert.equal(canTransitionIncidentStatus("DISMISSED", "REVIEWING"), false)
})

test("la consulta limita incidentes según el perfil", () => {
  const superAdmin = { id: "admin", name: "Admin", email: "admin@test", role: "SUPER_ADMIN", organizationId: null, organizationName: null, profile: null }
  const citizen = { id: "citizen", name: "Ciudadana", email: "citizen@test", role: "CITIZEN", organizationId: null, organizationName: null, profile: null, profileComplete: true }
  const organizationUser = { id: "user", name: "Agente", email: "user@test", role: "ORGANIZATION_USER", organizationId: "org-1", organizationName: "Organismo", profile: "ROADS" }
  assert.deepEqual(visibleIncidentWhere(superAdmin), {})
  assert.deepEqual(visibleIncidentWhere(citizen), { reportedById: "citizen" })
  assert.deepEqual(visibleIncidentWhere(organizationUser), {
    assignedOrganizationId: "org-1",
    incidentType: { code: { in: ["OBSTRUCTION", "INFRASTRUCTURE"] } },
    district: { organizations: { some: { organizationId: "org-1" } } },
  })
})

test("los esquemas aceptan estados y severidades conocidos y rechazan valores ajenos", () => {
  assert.equal(incidentStatusSchema.safeParse("PENDING").success, true)
  assert.equal(incidentStatusSchema.safeParse("UNKNOWN").success, false)
  assert.equal(incidentSeveritySchema.safeParse("CRITICAL").success, true)
  assert.equal(incidentSeveritySchema.safeParse("URGENT").success, false)
})
