"use client"

import type { AppRouter } from "@alerta/api"
import { useMutation } from "@tanstack/react-query"
import { contactStatuses, contactStatusLabels, contactTypes, contactTypeLabels, type ContactStatus, type ContactType } from "@alerta/shared"
import type { inferRouterOutputs } from "@trpc/server"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"

type ContactRecord = inferRouterOutputs<AppRouter>["contacts"]["list"][number]
type ContactFields = { name: string; lastName: string; type: ContactType; status: ContactStatus; email: string; phone: string; position: string }

function initialFields(contact: ContactRecord): ContactFields {
  return { name: contact.name, lastName: contact.lastName ?? "", type: contact.type, status: contact.status, email: contact.email ?? "", phone: contact.phone ?? "", position: contact.position ?? "" }
}

export function ContactEditForm({ contact, organizationId, onSaved, onCancel }: {
  contact: ContactRecord
  organizationId: string
  onSaved: () => Promise<void>
  onCancel: () => void
}) {
  const trpc = useTRPC()
  const [fields, setFields] = useState<ContactFields>(() => initialFields(contact))
  const update = useMutation(trpc.contacts.update.mutationOptions({ onSuccess: onSaved }))

  function submit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    update.mutate({
      id: contact.id,
      organizationId,
      name: fields.name,
      lastName: fields.lastName,
      type: fields.type,
      status: fields.status,
      email: fields.email.trim() || null,
      phone: fields.phone.trim() || null,
      position: fields.position.trim() || null,
    })
  }

  return <form data-testid={`contact-edit-${contact.id}`} onSubmit={submit} className="mt-4 grid gap-3 rounded-xl border border-line bg-mist/50 p-4 sm:grid-cols-2">
    <Field label="Nombre" id="edit-contact-name"><input id="edit-contact-name" required minLength={2} maxLength={160} value={fields.name} onChange={(event) => setFields({ ...fields, name: event.target.value })} className="form-input" /></Field>
    <Field label="Apellido" id="edit-contact-last-name"><input id="edit-contact-last-name" required minLength={2} maxLength={160} value={fields.lastName} onChange={(event) => setFields({ ...fields, lastName: event.target.value })} className="form-input" /></Field>
    <Field label="Tipo" id="edit-contact-type"><select id="edit-contact-type" value={fields.type} onChange={(event) => setFields({ ...fields, type: event.target.value as ContactType })} className="form-input">{contactTypes.map((type) => <option key={type} value={type}>{contactTypeLabels[type]}</option>)}</select></Field>
    <Field label="Estado" id="edit-contact-status"><select id="edit-contact-status" value={fields.status} onChange={(event) => setFields({ ...fields, status: event.target.value as ContactStatus })} className="form-input">{contactStatuses.map((status) => <option key={status} value={status}>{contactStatusLabels[status]}</option>)}</select></Field>
    <Field label="Cargo" id="edit-contact-position"><input id="edit-contact-position" maxLength={120} value={fields.position} onChange={(event) => setFields({ ...fields, position: event.target.value })} className="form-input" /></Field>
    <Field label="Email" id="edit-contact-email"><input id="edit-contact-email" type="email" maxLength={255} value={fields.email} onChange={(event) => setFields({ ...fields, email: event.target.value })} className="form-input" /></Field>
    <Field label="Teléfono" id="edit-contact-phone"><input id="edit-contact-phone" type="tel" maxLength={40} value={fields.phone} onChange={(event) => setFields({ ...fields, phone: event.target.value })} className="form-input" /></Field>
    {update.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{update.error.message}</p>}
    <div className="flex gap-2 sm:col-span-2"><button type="submit" disabled={update.isPending} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">Guardar contacto</button><button type="button" onClick={onCancel} className="rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-pine">Cancelar</button></div>
  </form>
}
