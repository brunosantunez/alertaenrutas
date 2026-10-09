import { CrmView } from "@/components/CrmView"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireSuperAdmin } from "@/lib/current-actor"

export default async function CrmPage() {
  const actor = await requireSuperAdmin()
  return <WorkspaceShell actor={actor} view="clients"><CrmView actor={actor} /></WorkspaceShell>
}
