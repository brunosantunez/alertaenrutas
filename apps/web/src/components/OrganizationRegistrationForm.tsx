"use client"

import type { Actor } from "@alerta/api"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { categoryLabels, clientPersonTypeLabels, clientPersonTypes, organizationCategories, type ClientPersonType, type OrganizationCategory } from "@alerta/shared"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"

type ClientForm = {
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
}

function localDate(): string {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function emptyForm(): ClientForm {
  return {
    name: "",
    legalName: "",
    personType: "LEGAL_ENTITY",
    category: "OTHER",
    taxId: "",
    email: "",
    phone: "",
    address: "",
    primaryDistrictId: "",
    registeredOn: localDate(),
  }
}

export function OrganizationRegistrationForm({ actor, onCreated, onCancel }: {
  actor: Extract<Actor, { role: "SUPER_ADMIN" }>
  onCreated: (id: string, name: string) => void
  onCancel: () => void
}) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const districts = useQuery(trpc.incidentCatalog.districts.queryOptions())
  const [form, setForm] = useState<ClientForm>(emptyForm)
  const createClient = useMutation(trpc.organizations.create.mutationOptions({
    onSuccess: async (client) => {
      await queryClient.invalidateQueries({ queryKey: trpc.organizations.list.queryKey() })
      onCreated(client.id, client.name)
    },
  }))

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    createClient.mutate({
      ...form,
      legalName: form.personType === "NATURAL_PERSON" ? form.name : form.legalName,
      taxId: form.taxId.trim() === "" ? null : form.taxId.replace(/[-.\s]/g, ""),
    })
  }

  return (
    <form data-testid="organization-form" onSubmit={submit} className="mb-8 overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-card">
      <div className="relative overflow-hidden bg-pine px-6 py-7 text-white sm:px-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full border-[24px] border-white/5" />
        <div className="pointer-events-none absolute right-20 top-8 h-24 w-24 rounded-full border border-mint/25" />
        <div className="relative flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-mint">01 / Registro CRM</p>
            <h3 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Nueva ficha de cliente</h3>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/75">Registrá una institución o una persona interesada. La ficha queda disponible para el seguimiento comercial sin crear una cuenta de acceso.</p>
          </div>
          <span className="rounded-full border border-mint/40 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-mint">Borrador · sin acceso</span>
        </div>
      </div>

      <div className="space-y-8 p-6 sm:p-8">
        <section aria-labelledby="client-identity-heading">
          <SectionHeading number="01" title="Identidad del cliente" id="client-identity-heading" description="Datos de la persona o institución y clasificación comercial." />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label={form.personType === "NATURAL_PERSON" ? "Nombre y apellido" : "Nombre de referencia"} id="client-name"><input id="client-name" data-testid="organization-name" required minLength={2} maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder={form.personType === "NATURAL_PERSON" ? "Ej. Ana Pérez" : "Ej. Bomberos Voluntarios de Eldorado"} className="form-input" /></Field>
            {form.personType === "LEGAL_ENTITY" && <Field label="Organización / razón social" id="client-legal-name"><input id="client-legal-name" data-testid="client-legal-name" required minLength={2} maxLength={160} value={form.legalName} onChange={(event) => setForm({ ...form, legalName: event.target.value })} placeholder="Nombre legal de la institución" className="form-input" /></Field>}
            <Field label="Tipo de persona" id="client-person-type"><select id="client-person-type" data-testid="client-person-type" value={form.personType} onChange={(event) => setForm({ ...form, personType: event.target.value as ClientPersonType })} className="form-input">{clientPersonTypes.map((type) => <option key={type} value={type}>{clientPersonTypeLabels[type]}</option>)}</select></Field>
            <Field label="Categoría de cliente" id="client-category"><select id="client-category" data-testid="organization-category" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value as OrganizationCategory })} className="form-input">{organizationCategories.map((category) => <option key={category} value={category}>{categoryLabels[category]}</option>)}</select></Field>
            <Field label="CUIT (opcional)" id="client-tax-id"><input id="client-tax-id" data-testid="client-tax-id" inputMode="numeric" pattern="[0-9.\- ]{11,15}" maxLength={15} value={form.taxId} onChange={(event) => setForm({ ...form, taxId: event.target.value })} placeholder="11 dígitos" className="form-input" /></Field>
          </div>
        </section>

        <section aria-labelledby="client-location-heading" className="border-t border-line pt-7">
          <SectionHeading number="02" title="Territorio y contacto" id="client-location-heading" description="Estos datos pertenecen a la ficha del cliente; las personas de contacto se agregan después." />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="Distrito principal" id="client-district"><select id="client-district" data-testid="client-district" required value={form.primaryDistrictId} onChange={(event) => setForm({ ...form, primaryDistrictId: event.target.value })} className="form-input"><option value="">Seleccionar distrito</option>{districts.data?.map((district) => <option key={district.id} value={district.id}>{district.name}</option>)}</select></Field>
            <Field label="Email de contacto" id="client-email"><input id="client-email" data-testid="client-email" type="email" required maxLength={255} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="contacto@ejemplo.com" className="form-input" /></Field>
            <Field label="Teléfono de contacto" id="client-phone"><input id="client-phone" data-testid="client-phone" type="tel" required minLength={6} maxLength={30} value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+54 3751 ..." className="form-input" /></Field>
            <Field label="Dirección" id="client-address"><input id="client-address" data-testid="client-address" required minLength={5} maxLength={200} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="Calle, número y localidad" className="form-input" /></Field>
          </div>
          {districts.error && <p role="alert" className="mt-3 text-sm text-danger">{districts.error.message}</p>}
          {districts.data?.length === 0 && <p className="mt-3 text-sm text-caution">Primero creá un distrito en Administración.</p>}
        </section>

        <section aria-labelledby="client-management-heading" className="border-t border-line pt-7">
          <SectionHeading number="03" title="Gestión de la ficha" id="client-management-heading" description="El responsable CRM y el estado quedan registrados desde el alta." />
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <Field label="Fecha de alta" id="client-registered-on"><input id="client-registered-on" data-testid="client-registered-on" type="date" required value={form.registeredOn} onChange={(event) => setForm({ ...form, registeredOn: event.target.value })} className="form-input" /></Field>
            <Field label="Responsable CRM" id="client-owner"><input id="client-owner" readOnly value={actor.name} className="form-input bg-mist/50" /></Field>
            <Field label="Estado inicial" id="client-status"><input id="client-status" readOnly value="Borrador · sin acceso" className="form-input bg-mist/50" /></Field>
          </div>
          <p className="mt-3 text-xs text-ink-faint">El identificador y la fecha de actualización se generan al guardar. El distrito principal no cambia la cobertura operativa.</p>
        </section>

        {createClient.error && <p role="alert" className="rounded-xl border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">{createClient.error.message}</p>}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="max-w-md text-sm text-ink-muted">La ficha se guardará sin cuenta de acceso. Después podrás asignar perfil, usuarios y cobertura.</p>
          <div className="flex gap-2"><button type="button" onClick={onCancel} className="rounded-xl border border-line px-4 py-3 text-sm font-bold text-pine hover:bg-mist focus-visible:outline-2 focus-visible:outline-fern">Cancelar</button><button data-testid="save-organization" type="submit" disabled={createClient.isPending || !districts.data?.length} className="rounded-xl bg-pine px-5 py-3 text-sm font-bold text-white hover:bg-pine-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fern disabled:opacity-60">{createClient.isPending ? "Guardando..." : "Guardar ficha de cliente"}</button></div>
        </div>
      </div>
    </form>
  )
}

function SectionHeading({ number, title, description, id }: { number: string; title: string; description: string; id: string }) {
  return <div className="flex gap-3"><span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mist text-xs font-black text-pine">{number}</span><div><h4 id={id} className="text-lg font-bold tracking-tight text-pine">{title}</h4><p className="mt-1 text-sm text-ink-muted">{description}</p></div></div>
}
