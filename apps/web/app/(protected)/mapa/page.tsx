import { IncidentMapView } from "@/components/IncidentMapView"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireActor } from "@/lib/current-actor"
import { redirect } from "next/navigation"

export default async function MapaPage() {
  const actor = await requireActor()
  if (actor.role === "CITIZEN") redirect("/mis-reportes")
  return <WorkspaceShell actor={actor} view="map"><IncidentMapView actor={actor} /></WorkspaceShell>
}
