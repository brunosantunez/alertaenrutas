"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { contactStatusLabels, contactTypeLabels, contactTypes, type ContactType } from "@alerta/shared"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"
import { ContactEditForm } from "./ContactEditForm"

type ContactForm = { name: string; lastName: string; type: ContactType; email: string; phone: string; position: string }
const emptyForm: ContactForm = { name: "", lastName: "", type: "INSTITUTIONAL", email: "", phone: "", position: "" }

function optionalText(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function ContactPanel({ organizationId, organizationName }: { organizationId: string; organizationName: string }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const contacts = useQuery(trpc.contacts.list.queryOptions({ organizationId }))
  const [form, setForm] = useState<ContactForm>(emptyForm)
  const [feedback, setFeedback] = useState<string>("")
  const [editingContactId, setEditingContactId] = useState<string | null>(null)
  const createContact = useMutation(
    trpc.contacts.create.mutationOptions({
      onSuccess: async () => {
        setForm(emptyForm)
        setFeedback("Contacto agregado al organismo.")
        await queryClient.invalidateQueries({ queryKey: trpc.contacts.list.queryKey({ organizationId }) })
        await queryClient.invalidateQueries({ queryKey: trpc.organizations.list.queryKey() })
      },
    }),
  )
  const setStatus = useMutation(trpc.contacts.setStatus.mutationOptions({
    onSuccess: async () => {
      setFeedback("Estado del contacto actualizado.")
      await queryClient.invalidateQueries({ queryKey: trpc.contacts.list.queryKey({ organizationId }) })
    },
  }))

  function submitContact(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    createContact.mutate({
      organizationId,
      name: form.name,
      lastName: form.lastName,
      type: form.type,
      email: optionalText(form.email),
      phone: optionalText(form.phone),
      position: optionalText(form.position),
    })
  }

  return (
    <section className="mt-7 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h3 className="text-lg font-bold">Contactos de {organizationName}</h3>
      <p className="mt-1 text-sm text-ink-muted">Personas de referencia de este cliente. Un contacto no obtiene cuenta de acceso automáticamente.</p>
      {feedback && <p role="status" className="mt-4 text-sm text-success">{feedback}</p>}
      {contacts.isPending && <p className="mt-4 text-sm">Cargando contactos...</p>}
      {contacts.error && <p role="alert" className="mt-4 text-sm text-danger">{contacts.error.message}</p>}
      <div className="mt-5 divide-y divide-line">
        {contacts.data?.map((contact) => <div key={contact.id} className="py-3 text-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><strong>{contact.name} {contact.lastName ?? ""}</strong><p className="mt-1 text-ink-muted">{contactTypeLabels[contact.type]}{contact.position ? ` · ${contact.position}` : ""}{contact.email ? ` · ${contact.email}` : ""}{contact.phone ? ` · ${contact.phone}` : ""}</p></div><div className="flex gap-2"><button type="button" onClick={() => setEditingContactId(contact.id)} className="rounded-lg border border-line px-3 py-2 text-xs font-bold text-pine">Editar</button><button type="button" data-testid={`contact-status-${contact.id}`} disabled={setStatus.isPending} onClick={() => setStatus.mutate({ organizationId, id: contact.id, status: contact.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" })} className="rounded-lg border border-line px-3 py-2 text-xs font-bold text-pine disabled:opacity-60">{contactStatusLabels[contact.status]} · {contact.status === "ACTIVE" ? "Desactivar" : "Activar"}</button></div></div>{editingContactId === contact.id && <ContactEditForm key={contact.id} contact={contact} organizationId={organizationId} onCancel={() => setEditingContactId(null)} onSaved={async () => { setEditingContactId(null); setFeedback("Contacto actualizado."); await queryClient.invalidateQueries({ queryKey: trpc.contacts.list.queryKey({ organizationId }) }) }} />}</div>)}
        {contacts.data?.length === 0 && <p className="py-3 text-sm text-ink-muted">Todavía no hay contactos.</p>}
      </div>
      <form onSubmit={submitContact} className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <Field label="Nombre" id="contact-name"><input id="contact-name" data-testid="contact-name" required minLength={2} maxLength={160} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="form-input" /></Field>
        <Field label="Apellido" id="contact-last-name"><input id="contact-last-name" data-testid="contact-last-name" required minLength={2} maxLength={160} value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} className="form-input" /></Field>
        <Field label="Tipo de contacto" id="contact-type"><select id="contact-type" data-testid="contact-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as ContactType })} className="form-input">{contactTypes.map((type) => <option key={type} value={type}>{contactTypeLabels[type]}</option>)}</select></Field>
        <Field label="Cargo" id="contact-position"><input id="contact-position" value={form.position} onChange={(event) => setForm({ ...form, position: event.target.value })} className="form-input" /></Field>
        <Field label="Email" id="contact-email"><input id="contact-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="form-input" /></Field>
        <Field label="Teléfono" id="contact-phone"><input id="contact-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="form-input" /></Field>
        {createContact.error && <p role="alert" className="sm:col-span-2 text-sm text-danger">{createContact.error.message}</p>}
        {setStatus.error && <p role="alert" className="sm:col-span-2 text-sm text-danger">{setStatus.error.message}</p>}
        <button type="submit" disabled={createContact.isPending} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start">Agregar contacto</button>
      </form>
    </section>
  )
}
