import { AdminView } from "@/components/AdminView"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireSuperAdmin } from "@/lib/current-actor"

export default async function AdminPage() {
  const actor = await requireSuperAdmin()
  return <WorkspaceShell actor={actor} view="admin"><AdminView /></WorkspaceShell>
}
