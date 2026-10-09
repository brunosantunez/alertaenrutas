import { OperationalTasksView } from "@/components/OperationalTasksView"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireActor } from "@/lib/current-actor"
import { redirect } from "next/navigation"

export default async function TareasPage() {
  const actor = await requireActor()
  if (actor.role === "CITIZEN") redirect("/mis-reportes")
  return <WorkspaceShell actor={actor} view="tasks"><OperationalTasksView actor={actor} /></WorkspaceShell>
}
