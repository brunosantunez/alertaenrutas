import DemoShell from "@/components/demo/DemoShell"
import { requireSuperAdmin } from "@/lib/current-actor"

export default async function CrmPage() {
  const actor = await requireSuperAdmin()
  return <DemoShell actor={actor} view="clients" />
}
