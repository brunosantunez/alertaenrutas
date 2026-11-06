import Link from "next/link"
import { OrganizationDetails } from "@/components/OrganizationDetails"
import { WorkspaceShell } from "@/components/WorkspaceShell"
import { requireSuperAdmin } from "@/lib/current-actor"

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireSuperAdmin()
  const { id } = await params

  return (
    <WorkspaceShell actor={actor} view="clients">
      <Link href="/crm" className="inline-flex rounded-lg px-1 py-2 text-sm font-semibold text-pine underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fern">Volver al directorio</Link>
      <div className="mt-4 border-b border-line pb-5">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Datos del cliente</h2>
        <p className="mt-2 text-sm text-ink-muted">Consultá y editá la ficha, los accesos, la cobertura y los contactos.</p>
      </div>
      <OrganizationDetails id={id} />
    </WorkspaceShell>
  )
}
