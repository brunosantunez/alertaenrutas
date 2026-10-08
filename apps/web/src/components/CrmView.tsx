"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  categoryLabels,
  organizationCategories,
  operationalProfiles,
  profileLabels,
  type OperationalProfile,
  type OrganizationCategory,
} from "@alerta/shared"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"
import { OrganizationDetails } from "./OrganizationDetails"

type OrganizationForm = {
  name: string
  category: OrganizationCategory
  profile: OperationalProfile
  firstUserName: string
  firstUserEmail: string
  firstUserPassword: string
}

const emptyOrganizationForm: OrganizationForm = {
  name: "",
  category: "OTHER",
  profile: "POLICE",
  firstUserName: "",
  firstUserEmail: "",
  firstUserPassword: "",
}

export function CrmView() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const organizations = useQuery(trpc.organizations.list.queryOptions())
  const [form, setForm] = useState<OrganizationForm>(emptyOrganizationForm)
  const [selectedOrganizationId, setSelectedOrganizationId] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string>("")
  const [showForm, setShowForm] = useState<boolean>(false)

  const createOrganization = useMutation(
    trpc.organizations.create.mutationOptions({
      onSuccess: async (organization) => {
        setFeedback(`${organization.name} fue dado de alta con su primer usuario.`)
        setForm(emptyOrganizationForm)
        setShowForm(false)
        setSelectedOrganizationId(organization.id)
        await queryClient.invalidateQueries({ queryKey: trpc.organizations.list.queryKey() })
      },
    }),
  )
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
        setFeedback("Acceso del organismo reactivado.")
        await queryClient.invalidateQueries({ queryKey: trpc.organizations.list.queryKey() })
      },
    }),
  )
  function submitOrganization(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    createOrganization.mutate({
      name: form.name,
      category: form.category,
      profile: form.profile,
      firstUser: {
        name: form.firstUserName,
        email: form.firstUserEmail,
        password: form.firstUserPassword,
      },
    })
  }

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
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">CRM de organismos</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">Administrá organismos, sus contactos y el acceso inicial a la plataforma.</p>
        </div>
        <button data-testid="new-organization" type="button" onClick={() => setShowForm((current) => !current)} className="rounded-xl bg-pine px-5 py-3 text-sm font-bold text-white hover:bg-pine-soft">
          {showForm ? "Cerrar formulario" : "+ Nuevo organismo"}
        </button>
      </div>

      <section className="mb-7 grid gap-4 sm:grid-cols-3" aria-label="Resumen CRM">
        <Metric label="Organismos registrados" value={organizations.data?.length ?? 0} />
        <Metric label="Con acceso activo" value={activeCount} />
        <Metric label="Contactos" value={contactCount} />
      </section>

      {feedback && <p role="status" className="mb-5 rounded-xl border border-sage bg-success-bg px-4 py-3 text-sm font-semibold text-pine">{feedback}</p>}
      {(suspendOrganization.error || reactivateOrganization.error) && (
        <p role="alert" className="mb-5 text-sm font-semibold text-danger">
          {suspendOrganization.error?.message ?? reactivateOrganization.error?.message}
        </p>
      )}

      {showForm && (
        <form data-testid="organization-form" onSubmit={submitOrganization} className="mb-7 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
          <div className="mb-5">
            <h3 className="text-lg font-bold">Alta de organismo</h3>
            <p className="mt-1 text-sm text-ink-muted">El perfil define las pantallas operativas. El tipo de organismo solo describe su función institucional.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nombre del organismo" id="organization-name">
              <input id="organization-name" data-testid="organization-name" required minLength={2} maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="form-input" />
            </Field>
            <Field label="Tipo de organismo" id="organization-category">
              <select id="organization-category" data-testid="organization-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as OrganizationCategory })} className="form-input">
                {organizationCategories.map((category) => <option key={category} value={category}>{categoryLabels[category]}</option>)}
              </select>
            </Field>
            <Field label="Perfil de interfaz" id="organization-profile">
              <select id="organization-profile" data-testid="organization-profile" value={form.profile} onChange={(event) => setForm({ ...form, profile: event.target.value as OperationalProfile })} className="form-input">
                {operationalProfiles.map((profile) => <option key={profile} value={profile}>{profileLabels[profile]}</option>)}
              </select>
            </Field>
            <div className="hidden md:block" />
            <Field label="Nombre del primer usuario" id="first-user-name">
              <input id="first-user-name" data-testid="first-user-name" required minLength={2} maxLength={160} value={form.firstUserName} onChange={(event) => setForm({ ...form, firstUserName: event.target.value })} className="form-input" />
            </Field>
            <Field label="Email de acceso" id="first-user-email">
              <input id="first-user-email" data-testid="first-user-email" type="email" required value={form.firstUserEmail} onChange={(event) => setForm({ ...form, firstUserEmail: event.target.value })} className="form-input" />
            </Field>
            <Field label="Contraseña inicial" id="first-user-password">
              <input id="first-user-password" data-testid="first-user-password" type="password" autoComplete="new-password" required minLength={12} value={form.firstUserPassword} onChange={(event) => setForm({ ...form, firstUserPassword: event.target.value })} className="form-input" />
            </Field>
          </div>
          {createOrganization.error && <p role="alert" className="mt-4 text-sm font-semibold text-danger">{createOrganization.error.message}</p>}
          <button data-testid="save-organization" type="submit" disabled={createOrganization.isPending} className="mt-6 rounded-xl bg-pine px-5 py-3 text-sm font-bold text-white hover:bg-pine-soft disabled:opacity-60">
            {createOrganization.isPending ? "Guardando..." : "Crear organismo y usuario"}
          </button>
        </form>
      )}

      <section className="rounded-2xl border border-line bg-white shadow-card">
        <div className="border-b border-line px-5 py-4">
          <h3 className="font-bold">Directorio de organismos</h3>
          <p className="mt-1 text-xs text-ink-faint">Los organismos aparecen aquí después de ser dados de alta.</p>
        </div>
        {organizations.isPending && <p className="p-6 text-sm text-ink-muted">Cargando organismos...</p>}
        {organizations.error && <p role="alert" className="p-6 text-sm text-danger">{organizations.error.message}</p>}
        {organizations.data?.length === 0 && <p className="p-6 text-sm text-ink-muted">Aún no hay organismos. Creá el primero desde el botón superior.</p>}
        <div className="grid gap-4 p-5 md:grid-cols-2">
          {organizations.data?.map((organization) => (
            <article key={organization.id} data-testid={`organization-${organization.id}`} className="rounded-2xl border border-line bg-canvas p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-fern">{categoryLabels[organization.category]}</p>
                  <h4 className="mt-2 text-lg font-bold">{organization.name}</h4>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${organization.status === "ACTIVE" ? "bg-success-bg text-success" : "bg-neutral-bg text-neutral"}`}>
                  {organization.status === "ACTIVE" ? "Activo" : "Suspendido"}
                </span>
              </div>
              <p className="mt-3 text-sm text-ink-muted">Interfaz: {organization.profile ? profileLabels[organization.profile] : "Sin asignar"}</p>
              <p className="mt-1 text-xs text-ink-faint">{organization._count.users} usuario(s) · {organization._count.contacts} contacto(s)</p>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                <button type="button" onClick={() => setSelectedOrganizationId(organization.id)} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-pine hover:bg-mist">Ver ficha y usuarios</button>
                <button type="button" disabled={suspendOrganization.isPending || reactivateOrganization.isPending} onClick={() => organization.status === "ACTIVE" ? suspendOrganization.mutate({ id: organization.id }) : reactivateOrganization.mutate({ id: organization.id })} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-bold text-pine hover:bg-mist disabled:opacity-60">
                  {organization.status === "ACTIVE" ? "Suspender acceso" : "Reactivar acceso"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {selectedOrganization && selectedOrganization.profile && (
        <OrganizationDetails
          key={selectedOrganization.id}
          id={selectedOrganization.id}
          name={selectedOrganization.name}
          category={selectedOrganization.category}
          profile={selectedOrganization.profile}
        />
      )}

      <section className="mt-7 grid gap-4 md:grid-cols-3" aria-label="Próximas áreas del CRM">
        {["Interacciones", "Oportunidades", "Seguimiento"].map((label) => (
          <article key={label} className="rounded-2xl border border-dashed border-sage bg-white p-5">
            <h3 className="font-bold">{label}</h3>
            <p className="mt-2 text-sm text-ink-muted">Interfaz prevista para la siguiente etapa del CRM.</p>
          </article>
        ))}
      </section>
    </>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return <article className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold text-pine">{value}</p><p className="mt-1 text-sm text-ink-muted">{label}</p></article>
}
