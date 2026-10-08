"use client"

import { useQuery } from "@tanstack/react-query"
import { useTRPC } from "@/lib/trpc"

export function AdminView() {
  const trpc = useTRPC()
  const organizations = useQuery(trpc.organizations.list.queryOptions())
  const active = organizations.data?.filter((organization) => organization.status === "ACTIVE").length ?? 0

  return (
    <>
      <div className="mb-7">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-fern">Configuración central</p>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Administración del sistema</h2>
        <p className="mt-2 text-sm text-ink-muted">Accesos institucionales y perfiles asignados por el super administrador.</p>
      </div>
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold">{organizations.data?.length ?? 0}</p><p className="text-sm text-ink-muted">Organismos registrados</p></div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold">{active}</p><p className="text-sm text-ink-muted">Con acceso activo</p></div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold">{organizations.data?.reduce((sum, organization) => sum + organization._count.users, 0) ?? 0}</p><p className="text-sm text-ink-muted">Usuarios institucionales</p></div>
      </section>
      {organizations.error && <p role="alert" className="mt-5 text-sm text-danger">{organizations.error.message}</p>}
      <div className="mt-7 rounded-2xl border border-line bg-white p-6 shadow-card">
        <h3 className="font-bold">Alta y suspensión de organismos</h3>
        <p className="mt-2 text-sm text-ink-muted">Estas acciones se gestionan desde el CRM, donde cada organismo queda vinculado a su perfil y primer usuario.</p>
        <a href="/crm" className="mt-5 inline-block rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white">Abrir CRM</a>
      </div>
    </>
  )
}
