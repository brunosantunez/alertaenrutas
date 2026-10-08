"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"

type ContactForm = { name: string; email: string; phone: string; position: string }
const emptyForm: ContactForm = { name: "", email: "", phone: "", position: "" }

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

  function submitContact(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    createContact.mutate({
      organizationId,
      name: form.name,
      email: optionalText(form.email),
      phone: optionalText(form.phone),
      position: optionalText(form.position),
    })
  }

  return (
    <section className="mt-7 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h3 className="text-lg font-bold">Contactos de {organizationName}</h3>
      <p className="mt-1 text-sm text-ink-muted">Personas de referencia de este organismo. Un contacto no es una cuenta de acceso.</p>
      {feedback && <p role="status" className="mt-4 text-sm text-success">{feedback}</p>}
      {contacts.isPending && <p className="mt-4 text-sm">Cargando contactos...</p>}
      {contacts.error && <p role="alert" className="mt-4 text-sm text-danger">{contacts.error.message}</p>}
      <div className="mt-5 divide-y divide-line">
        {contacts.data?.map((contact) => <div key={contact.id} className="py-3 text-sm"><strong>{contact.name}</strong><span className="ml-2 text-ink-muted">{contact.position ?? ""} {contact.email ?? ""}</span></div>)}
        {contacts.data?.length === 0 && <p className="py-3 text-sm text-ink-muted">Todavía no hay contactos.</p>}
      </div>
      <form onSubmit={submitContact} className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <Field label="Nombre" id="contact-name"><input id="contact-name" data-testid="contact-name" required minLength={2} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="form-input" /></Field>
        <Field label="Cargo" id="contact-position"><input id="contact-position" value={form.position} onChange={(event) => setForm({ ...form, position: event.target.value })} className="form-input" /></Field>
        <Field label="Email" id="contact-email"><input id="contact-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="form-input" /></Field>
        <Field label="Teléfono" id="contact-phone"><input id="contact-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} className="form-input" /></Field>
        {createContact.error && <p role="alert" className="sm:col-span-2 text-sm text-danger">{createContact.error.message}</p>}
        <button type="submit" disabled={createContact.isPending} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start">Agregar contacto</button>
      </form>
    </section>
  )
}
