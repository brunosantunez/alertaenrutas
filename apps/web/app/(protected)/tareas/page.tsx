import DemoShell from "@/components/demo/DemoShell"
import { requireActor } from "@/lib/current-actor"

export default async function TareasPage() {
  const actor = await requireActor()
  return <DemoShell actor={actor} view="tasks" />
}
