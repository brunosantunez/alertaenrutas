"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { interactionStatuses, interactionStatusLabels, type InteractionStatus } from "@alerta/shared"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"
import type { ContactOption } from "./CrmActivityPanel"

type InteractionType = "CALL" | "EMAIL" | "MEETING" | "OTHER"
type InteractionForm = {
  contactId: string
  type: InteractionType
  status: InteractionStatus
  summary: string
  outcome: string
  nextContactAt: string
}

const emptyForm: InteractionForm = { contactId: "", type: "CALL", status: "OPEN", summary: "", outcome: "", nextContactAt: "" }
const typeLabels: Record<InteractionType, string> = {
  CALL: "Llamada",
  EMAIL: "Correo",
  MEETING: "Reunión",
  OTHER: "Otra",
}

function optionalText(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function InteractionsPanel({ organizationId, contacts }: { organizationId: string; contacts: ContactOption[] }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const interactions = useQuery(trpc.interactions.list.queryOptions({ organizationId }))
  const [form, setForm] = useState<InteractionForm>(emptyForm)
  const [feedback, setFeedback] = useState<string>("")
  const createInteraction = useMutation(trpc.interactions.create.mutationOptions({
    onSuccess: async () => {
      setForm(emptyForm)
      setFeedback("Interacción registrada.")
      await queryClient.invalidateQueries({ queryKey: trpc.interactions.list.queryKey({ organizationId }) })
    },
  }))
  const updateStatus = useMutation(trpc.interactions.updateStatus.mutationOptions({
    onSuccess: async () => {
      setFeedback("Estado de la interacción actualizado.")
      await queryClient.invalidateQueries({ queryKey: trpc.interactions.list.queryKey({ organizationId }) })
    },
  }))

  function submitInteraction(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    createInteraction.mutate({
      organizationId,
      contactId: form.contactId || null,
      type: form.type,
      status: form.status,
      summary: form.summary,
      outcome: optionalText(form.outcome),
      nextContactAt: form.nextContactAt ? new Date(form.nextContactAt).toISOString() : null,
    })
  }

  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h4 className="text-lg font-bold">Interacciones</h4>
      <p className="mt-1 text-sm text-ink-muted">Historial de conversaciones con el organismo.</p>
      {feedback && <p role="status" className="mt-3 text-sm text-success">{feedback}</p>}
      {interactions.isPending && <p className="mt-4 text-sm text-ink-muted">Cargando interacciones...</p>}
      {interactions.error && <p role="alert" className="mt-4 text-sm text-danger">{interactions.error.message}</p>}
      {interactions.data?.length === 0 && <p className="mt-4 text-sm text-ink-muted">Todavía no hay interacciones.</p>}
      <div className="mt-4 divide-y divide-line">
        {interactions.data?.map((interaction) => (
          <div key={interaction.id} className="py-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{typeLabels[interaction.type]} · {interaction.contact?.name ?? "Organismo"}</strong>
              <time className="text-ink-faint">{new Date(interaction.occurredAt).toLocaleString("es-AR")}</time>
            </div>
            <p className="mt-1 whitespace-pre-wrap text-ink-muted">{interaction.summary}</p>
            {interaction.outcome && <p className="mt-1 text-ink-muted">Resultado: {interaction.outcome}</p>}
            <p className="mt-1 text-xs text-ink-faint">Registró: {interaction.recordedBy.name}{interaction.nextContactAt ? ` · Próximo contacto: ${new Date(interaction.nextContactAt).toLocaleString("es-AR")}` : ""}</p>
            <select aria-label={`Estado de la interacción ${interaction.id}`} value={interaction.status} disabled={updateStatus.isPending} onChange={(event) => updateStatus.mutate({ organizationId, id: interaction.id, status: event.target.value as InteractionStatus })} className="form-input mt-2 max-w-xs">{interactionStatuses.map((status) => <option key={status} value={status}>{interactionStatusLabels[status]}</option>)}</select>
          </div>
        ))}
      </div>
      <form data-testid="interaction-form" onSubmit={submitInteraction} className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <Field label="Medio" id="interaction-type">
          <select id="interaction-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as InteractionType })} className="form-input">
            {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Contacto" id="interaction-contact">
          <select id="interaction-contact" value={form.contactId} onChange={(event) => setForm({ ...form, contactId: event.target.value })} className="form-input">
            <option value="">Organismo en general</option>
            {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name}</option>)}
          </select>
        </Field>
        <Field label="Estado" id="interaction-status"><select id="interaction-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as InteractionStatus })} className="form-input">{interactionStatuses.map((status) => <option key={status} value={status}>{interactionStatusLabels[status]}</option>)}</select></Field>
        <Field label="Resumen" id="interaction-summary">
          <textarea id="interaction-summary" data-testid="interaction-summary" required minLength={2} maxLength={2000} rows={3} value={form.summary} onChange={(event) => setForm({ ...form, summary: event.target.value })} className="form-input" />
        </Field>
        <Field label="Resultado" id="interaction-outcome">
          <textarea id="interaction-outcome" minLength={2} maxLength={2000} rows={3} value={form.outcome} onChange={(event) => setForm({ ...form, outcome: event.target.value })} className="form-input" />
          <span className="mt-1 block text-xs text-ink-muted">Opcional. Si escribís algo, usá al menos 2 caracteres.</span>
        </Field>
        <Field label="Próximo contacto" id="interaction-next-contact">
          <input id="interaction-next-contact" type="datetime-local" value={form.nextContactAt} onChange={(event) => setForm({ ...form, nextContactAt: event.target.value })} className="form-input" />
        </Field>
        {createInteraction.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{createInteraction.error.message}</p>}
        {updateStatus.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{updateStatus.error.message}</p>}
        <button data-testid="save-interaction" type="submit" disabled={createInteraction.isPending} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start">Registrar interacción</button>
      </form>
    </article>
  )
}
