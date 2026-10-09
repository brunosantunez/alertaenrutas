import { OperationalDashboard } from "@/components/OperationalDashboard"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireActor } from "@/lib/current-actor"
import { redirect } from "next/navigation"

export default async function InicioPage() {
  const actor = await requireActor()
  if (actor.role === "CITIZEN") redirect("/mis-reportes")
  return <WorkspaceShell actor={actor} view="dashboard"><OperationalDashboard actor={actor} /></WorkspaceShell>
}
