import { OpportunityFlowView } from "@/components/OpportunityFlowView"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireSuperAdmin } from "@/lib/current-actor"

export default async function OpportunitiesPage() {
  const actor = await requireSuperAdmin()
  return <WorkspaceShell actor={actor} view="opportunities"><OpportunityFlowView /></WorkspaceShell>
}
