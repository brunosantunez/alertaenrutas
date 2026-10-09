import { redirect } from "next/navigation"
import { CitizenReportsView } from "@/components/CitizenReportsView"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireActor } from "@/lib/current-actor"

export default async function MisReportesPage() {
  const actor = await requireActor()
  if (actor.role !== "CITIZEN") redirect(actor.role === "SUPER_ADMIN" ? "/crm" : "/inicio")
  return <WorkspaceShell actor={actor} view="my-reports"><CitizenReportsView actor={actor} /></WorkspaceShell>
}
