"use client"

import type { Actor } from "@alerta/api"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { categoryLabels, profileLabels } from "@alerta/shared"
import { useState } from "react"
import { useTRPC } from "@/lib/trpc"
import { OrganizationDetails } from "./OrganizationDetails"
import { OrganizationRegistrationForm } from "./OrganizationRegistrationForm"
import { ListSkeleton } from "./LoadingStates"

export function CrmView({ actor }: { actor: Extract<Actor, { role: "SUPER_ADMIN" }> }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const organizations = useQuery(trpc.organizations.list.queryOptions())
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string>("")
  const [showForm, setShowForm] = useState<boolean>(false)

  const suspendOrganization = useMutation(
    trpc.organizations.suspend.mutationOptions({
      onSuccess: async () => {
        setFeedback("Acceso del organismo suspendido.")
        await queryClient.invalidateQueries({ queryKey: trpc.organizations.list.queryKey() })
      },
    }),
  )
  const reactivateOrganization = useMutation(
    trpc.organizations.reactivate.mutationOptions({
      onSuccess: async () => {
        setFeedback("Acceso del organismo activado.")
        await queryClient.invalidateQueries({ queryKey: trpc.organizations.list.queryKey() })
      },
    }),
  )
  const selectedOrganization = organizations.data?.find(
    (organization) => organization.id === selectedOrganizationId,
  )
  const activeCount = organizations.data?.filter((organization) => organization.status === "ACTIVE").length ?? 0
  const contactCount = organizations.data?.reduce((sum, organization) => sum + organization._count.contacts, 0) ?? 0

  return (
    <>
      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-widest text-fern">Red institucional</p>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">CRM institucional</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">Registrá clientes, personas de contacto y seguimiento. El acceso operativo se habilita desde cada ficha.</p>
        </div>
        <button data-testid="new-organization" type="button" onClick={() => setShowForm((current) => !current)} className="rounded-xl bg-pine px-5 py-3 text-sm font-bold text-white hover:bg-pine-soft">
          {showForm ? "Cerrar formulario" : "+ Nuevo cliente"}
        </button>
      </div>

      <section className="mb-7 grid gap-4 sm:grid-cols-3" aria-label="Resumen CRM">
        <Metric label="Clientes registrados" value={organizations.data?.length ?? 0} />
        <Metric label="Con acceso activo" value={activeCount} />
        <Metric label="Contactos" value={contactCount} />
      </section>

      {feedback && <p role="status" className="mb-5 rounded-xl border border-sage bg-success-bg px-4 py-3 text-sm font-semibold text-pine">{feedback}</p>}
      {(suspendOrganization.error || reactivateOrganization.error) && (
        <p role="alert" className="mb-5 text-sm font-semibold text-danger">
          {suspendOrganization.error?.message ?? reactivateOrganization.error?.message}
        </p>
      )}

      {showForm && <OrganizationRegistrationForm actor={actor} onCancel={() => setShowForm(false)} onCreated={(id, name) => { setFeedback(`${name} se registró como cliente. Completá perfil y usuario para habilitar su acceso.`); setShowForm(false); setSelectedOrganizationId(id) }} />}

      <section className="rounded-2xl border border-line bg-white shadow-card">
        <div className="border-b border-line px-5 py-4">
          <h3 className="font-bold">Directorio de clientes</h3>
          <p className="mt-1 text-xs text-ink-faint">Fichas institucionales, responsables y estado de acceso.</p>
        </div>
        {organizations.isPending && <div className="p-5"><ListSkeleton /></div>}
        {organizations.error && <p role="alert" className="p-6 text-sm text-danger">{organizations.error.message}</p>}
        {organizations.data?.length === 0 && <p className="p-6 text-sm text-ink-muted">Aún no hay clientes. Creá la primera ficha desde el botón superior.</p>}
        <div className="grid gap-4 p-5 md:grid-cols-2">
          {organizations.data?.map((organization) => (
            <article key={organization.id} data-testid={`organization-${organization.id}`} className="rounded-2xl border border-line bg-canvas p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-fern">{categoryLabels[organization.category]}</p>
                  <h4 className="mt-2 text-lg font-bold">{organization.name}</h4>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${organization.status === "ACTIVE" ? "bg-success-bg text-success" : "bg-neutral-bg text-neutral"}`}>
                  {organization.status === "ACTIVE" ? "Activo" : organization.status === "DRAFT" ? "Borrador" : "Suspendido"}
                </span>
              </div>
              <p className="mt-3 text-sm text-ink-muted">{organization.legalName} · {organization.primaryDistrict?.name ?? "Distrito pendiente"}</p>
              <p className="mt-1 text-sm text-ink-muted">Responsable CRM: {organization.crmOwner?.name ?? "Sin asignar"} · Interfaz: {organization.profile ? profileLabels[organization.profile] : "Sin asignar"}</p>
              <p className="mt-1 text-xs text-ink-faint">{organization._count.users} usuario(s) · {organization._count.contacts} contacto(s) · {organization._count.districts} distrito(s)</p>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                <button type="button" onClick={() => setSelectedOrganizationId(organization.id)} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-pine hover:bg-mist">Ver ficha y accesos</button>
                {organization.status === "ACTIVE" && <button type="button" disabled={suspendOrganization.isPending} onClick={() => suspendOrganization.mutate({ id: organization.id })} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-pine hover:bg-mist disabled:opacity-60">Suspender acceso</button>}
                {organization.status !== "ACTIVE" && organization.profile && organization._count.users > 0 && organization._count.districts > 0 && <button type="button" disabled={reactivateOrganization.isPending} onClick={() => reactivateOrganization.mutate({ id: organization.id })} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-pine hover:bg-mist disabled:opacity-60">{organization.status === "DRAFT" ? "Activar acceso" : "Reactivar acceso"}</button>}
              </div>
            </article>
          ))}
        </div>
      </section>

      {selectedOrganization && (
        <OrganizationDetails
          key={selectedOrganization.id}
          id={selectedOrganization.id}
          name={selectedOrganization.name}
        />
      )}

    </>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return <article className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold text-pine">{value}</p><p className="mt-1 text-sm text-ink-muted">{label}</p></article>
}
