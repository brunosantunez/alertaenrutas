import { IncidentsView } from "@/components/IncidentsView"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireActor } from "@/lib/current-actor"
import { redirect } from "next/navigation"

export default async function AlertasPage() {
  const actor = await requireActor()
  if (actor.role === "CITIZEN") redirect("/mis-reportes")
  return <WorkspaceShell actor={actor} view="alerts"><IncidentsView actor={actor} /></WorkspaceShell>
}
