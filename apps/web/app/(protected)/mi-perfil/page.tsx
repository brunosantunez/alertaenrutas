import { redirect } from "next/navigation"
import { CitizenProfileForm } from "@/components/CitizenProfileForm"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireActor } from "@/lib/current-actor"

export default async function MiPerfilPage() {
  const actor = await requireActor()
  if (actor.role !== "CITIZEN") redirect(actor.role === "SUPER_ADMIN" ? "/crm" : "/inicio")
  return <WorkspaceShell actor={actor} view="profile"><div className="mx-auto max-w-4xl"><CitizenProfileForm /></div></WorkspaceShell>
}
