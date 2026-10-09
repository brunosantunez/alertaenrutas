import { redirect } from "next/navigation"
import { IncidentReportForm } from "@/components/IncidentReportForm"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireActor } from "@/lib/current-actor"

export default async function ReportarPage() {
  const actor = await requireActor()
  if (actor.role !== "CITIZEN") redirect(actor.role === "SUPER_ADMIN" ? "/crm" : "/inicio")
  if (!actor.profileComplete) redirect("/mi-perfil")
  return <WorkspaceShell actor={actor} view="report"><div className="mx-auto max-w-4xl"><IncidentReportForm /></div></WorkspaceShell>
}
