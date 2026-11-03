"use client"

import type { AppRouter } from "@alerta/api"
import { useMutation, useQuery } from "@tanstack/react-query"
import { categoryLabels, clientPersonTypeLabels, clientPersonTypes, operationalProfiles, organizationCategories, profileLabels, type ClientPersonType, type OperationalProfile, type OrganizationCategory } from "@alerta/shared"
import type { inferRouterOutputs } from "@trpc/server"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"

type ClientRecord = inferRouterOutputs<AppRouter>["organizations"]["get"]
type ProfileForm = {
  name: string
  legalName: string
  personType: ClientPersonType
  category: OrganizationCategory
  taxId: string
  email: string
  phone: string
  address: string
  primaryDistrictId: string
  registeredOn: string
  profile: OperationalProfile | ""
}

function initialForm(client: ClientRecord): ProfileForm {
  return {
    name: client.name,
    legalName: client.legalName,
    personType: client.personType,
    category: client.category,
    taxId: client.taxId ?? "",
    email: client.email ?? "",
    phone: client.phone ?? "",
    address: client.address ?? "",
    primaryDistrictId: client.primaryDistrictId ?? "",
    registeredOn: new Date(client.registeredOn).toISOString().slice(0, 10),
    profile: client.profile ?? "",
  }
}

export function ClientProfileForm({ client, onSaved }: { client: ClientRecord; onSaved: () => Promise<void> }) {
  const trpc = useTRPC()
  const districts = useQuery(trpc.incidentCatalog.districts.queryOptions())
  const [form, setForm] = useState<ProfileForm>(() => initialForm(client))
  const [feedback, setFeedback] = useState<string>("")
  const updateClient = useMutation(trpc.organizations.update.mutationOptions({
    onSuccess: async () => {
      setFeedback("Ficha de cliente actualizada.")
      await onSaved()
    },
  }))

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    updateClient.mutate({
      ...form,
      id: client.id,
      legalName: form.personType === "NATURAL_PERSON" ? form.name : form.legalName,
      taxId: form.taxId.trim() === "" ? null : form.taxId.replace(/[-.\s]/g, ""),
      profile: form.profile || null,
    })
  }

  return (
    <section className="mt-7 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line bg-gradient-to-r from-mist to-white px-5 py-5 sm:px-7">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-fern">Ficha de cliente</p><h3 className="mt-1 text-xl font-bold text-pine">{client.name}</h3>{client.personType === "LEGAL_ENTITY" && <p className="mt-1 text-sm text-ink-muted">{client.legalName}</p>}</div>
        <span className="rounded-full border border-line bg-white px-3 py-1 text-xs font-bold text-pine">{client.status === "ACTIVE" ? "Acceso activo" : client.status === "DRAFT" ? "Borrador" : "Acceso suspendido"}</span>
      </div>
      <form onSubmit={submit} className="p-5 sm:p-7">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={form.personType === "NATURAL_PERSON" ? "Nombre y apellido" : "Nombre de referencia"} id="edit-client-name"><input id="edit-client-name" data-testid="edit-organization-name" required minLength={2} maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="form-input" /></Field>
          {form.personType === "LEGAL_ENTITY" && <Field label="Organización / razón social" id="edit-client-legal-name"><input id="edit-client-legal-name" data-testid="edit-client-legal-name" required minLength={2} maxLength={160} value={form.legalName} onChange={(event) => setForm({ ...form, legalName: event.target.value })} className="form-input" /></Field>}
          <Field label="Tipo de persona" id="edit-client-person-type"><select id="edit-client-person-type" value={form.personType} onChange={(event) => setForm({ ...form, personType: event.target.value as ClientPersonType })} className="form-input">{clientPersonTypes.map((option) => <option key={option} value={option}>{clientPersonTypeLabels[option]}</option>)}</select></Field>
          <Field label="Categoría de cliente" id="edit-client-category"><select id="edit-client-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as OrganizationCategory })} className="form-input">{organizationCategories.map((option) => <option key={option} value={option}>{categoryLabels[option]}</option>)}</select></Field>
          <Field label="CUIT (opcional)" id="edit-client-tax-id"><input id="edit-client-tax-id" inputMode="numeric" pattern="[0-9.\- ]{11,15}" maxLength={15} value={form.taxId} onChange={(event) => setForm({ ...form, taxId: event.target.value })} className="form-input" /></Field>
          <Field label="Distrito principal" id="edit-client-district"><select id="edit-client-district" required value={form.primaryDistrictId} onChange={(event) => setForm({ ...form, primaryDistrictId: event.target.value })} className="form-input"><option value="">Seleccionar distrito</option>{districts.data?.map((district) => <option key={district.id} value={district.id}>{district.name}</option>)}</select></Field>
          <Field label="Email de contacto" id="edit-client-email"><input id="edit-client-email" type="email" required maxLength={255} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="form-input" /></Field>
          <Field label="Teléfono de contacto" id="edit-client-phone"><input id="edit-client-phone" type="tel" required minLength={6} maxLength={30} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="form-input" /></Field>
          <div className="md:col-span-2"><Field label="Dirección" id="edit-client-address"><input id="edit-client-address" required minLength={5} maxLength={200} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} className="form-input" /></Field></div>
        </div>

        <div className="mt-7 border-t border-line pt-6"><h4 className="font-bold text-pine">Gestión y acceso</h4><p className="mt-1 text-sm text-ink-muted">Elegir un perfil no activa el acceso: primero creá un usuario y luego activá la ficha.</p></div>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <Field label="Fecha de alta" id="edit-client-registered-on"><input id="edit-client-registered-on" type="date" required value={form.registeredOn} onChange={(event) => setForm({ ...form, registeredOn: event.target.value })} className="form-input" /></Field>
          <Field label="Perfil de interfaz" id="edit-client-profile"><select id="edit-client-profile" data-testid="edit-organization-profile" value={form.profile} onChange={(event) => setForm({ ...form, profile: event.target.value as OperationalProfile | "" })} className="form-input"><option value="">Sin perfil</option>{operationalProfiles.map((option) => <option key={option} value={option}>{profileLabels[option]}</option>)}</select></Field>
        </div>
        <div className="mt-5 grid gap-2 rounded-xl border border-line bg-canvas p-4 text-xs text-ink-muted sm:grid-cols-2"><p><strong>ID:</strong> {client.id}</p><p><strong>Estado:</strong> {client.status}</p><p><strong>Responsable CRM:</strong> {client.crmOwner?.name ?? "Sin asignar"}</p><p><strong>Actualización:</strong> {new Date(client.updatedAt).toLocaleString("es-AR")}</p></div>
        {districts.error && <p role="alert" className="mt-4 text-sm text-danger">{districts.error.message}</p>}
        {districts.data?.length === 0 && <p role="status" className="mt-4 text-sm text-caution">No hay distritos activos. Creá o activá uno en Administración para guardar la ficha.</p>}
        {feedback && <p role="status" className="mt-4 text-sm text-success">{feedback}</p>}
        {updateClient.error && <p role="alert" className="mt-4 text-sm text-danger">{updateClient.error.message}</p>}
        <button type="submit" disabled={updateClient.isPending || !districts.data?.length} className="mt-5 rounded-xl bg-pine px-5 py-3 text-sm font-bold text-white hover:bg-pine-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fern disabled:opacity-60">{updateClient.isPending ? "Guardando..." : "Guardar ficha"}</button>
      </form>
    </section>
  )
}
