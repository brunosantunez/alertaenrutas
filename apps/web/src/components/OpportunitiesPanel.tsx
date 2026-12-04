"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"
import type { ContactOption } from "./CrmActivityPanel"

type OpportunityStage = "OPEN" | "IN_PROGRESS" | "WON" | "LOST"
type OpportunityForm = { contactId: string; title: string; email: string; description: string; estimatedAmount: string; currencyCode: string; probability: string; expectedCloseOn: string }

const emptyForm: OpportunityForm = { contactId: "", title: "", email: "", description: "", estimatedAmount: "", currencyCode: "ARS", probability: "", expectedCloseOn: "" }
const stageLabels: Record<OpportunityStage, string> = {
  OPEN: "Abierta",
  IN_PROGRESS: "En gestión",
  WON: "Concretada",
  LOST: "Descartada",
}

export function OpportunitiesPanel({ organizationId, contacts }: { organizationId: string; contacts: ContactOption[] }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const opportunities = useQuery(trpc.opportunities.list.queryOptions({ organizationId }))
  const [form, setForm] = useState<OpportunityForm>(emptyForm)
  const [feedback, setFeedback] = useState<string>("")

  async function refreshOpportunities(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: trpc.opportunities.list.queryKey({ organizationId }) })
  }

  const createOpportunity = useMutation(trpc.opportunities.create.mutationOptions({
    onSuccess: async () => {
      setForm(emptyForm)
      setFeedback("Oportunidad creada.")
      await refreshOpportunities()
    },
  }))
  const updateStage = useMutation(trpc.opportunities.updateStage.mutationOptions({
    onSuccess: async () => {
      setFeedback("Etapa actualizada.")
      await refreshOpportunities()
    },
  }))

  function submitOpportunity(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    createOpportunity.mutate({
      organizationId,
      contactId: form.contactId || null,
      title: form.title,
      email: form.email.trim(),
      description: form.description.trim() || null,
      estimatedAmount: form.estimatedAmount.trim() || null,
      currencyCode: form.estimatedAmount.trim() ? form.currencyCode : null,
      probability: form.probability === "" ? null : Number(form.probability),
      expectedCloseOn: form.expectedCloseOn || null,
    })
  }

  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h4 className="text-lg font-bold">Oportunidades</h4>
      <p className="mt-1 text-sm text-ink-muted">Propuestas o acuerdos para impulsar con el organismo.</p>
      {feedback && <p role="status" className="mt-3 text-sm text-success">{feedback}</p>}
      {opportunities.isPending && <p className="mt-4 text-sm text-ink-muted">Cargando oportunidades...</p>}
      {opportunities.error && <p role="alert" className="mt-4 text-sm text-danger">{opportunities.error.message}</p>}
      {opportunities.data?.length === 0 && <p className="mt-4 text-sm text-ink-muted">Todavía no hay oportunidades.</p>}
      <div className="mt-4 divide-y divide-line">
        {opportunities.data?.map((opportunity) => (
          <div key={opportunity.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start">
            <div className="text-sm">
              <strong>{opportunity.title}</strong>
              {opportunity.email && <p className="mt-1 text-xs text-ink-muted">Email: {opportunity.email}</p>}
              {opportunity.description && <p className="mt-1 whitespace-pre-wrap text-ink-muted">{opportunity.description}</p>}
              {(opportunity.estimatedAmount !== null || opportunity.probability !== null || opportunity.expectedCloseOn !== null) && <p className="mt-1 text-xs font-semibold text-fern">{opportunity.estimatedAmount !== null ? `${opportunity.estimatedAmount} ${opportunity.currencyCode}` : "Sin monto"}{opportunity.probability !== null ? ` · Probabilidad ${opportunity.probability}%` : ""}{opportunity.expectedCloseOn ? ` · Cierre estimado ${new Date(opportunity.expectedCloseOn).toLocaleDateString("es-AR")}` : ""}</p>}
              <p className="mt-1 text-xs text-ink-faint">{opportunity.contact?.name ?? "Organismo en general"} · Responsable: {opportunity.owner.name}</p>
            </div>
            <select
              aria-label={`Etapa de ${opportunity.title}`}
              value={opportunity.stage}
              disabled={updateStage.isPending}
              onChange={(event) => updateStage.mutate({ organizationId, id: opportunity.id, stage: event.target.value as OpportunityStage })}
              className="form-input sm:w-40"
            >
              {Object.entries(stageLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        ))}
      </div>
      {updateStage.error && <p role="alert" className="text-sm text-danger">{updateStage.error.message}</p>}
      <form data-testid="opportunity-form" onSubmit={submitOpportunity} className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <Field label="Título" id="opportunity-title">
          <input id="opportunity-title" data-testid="opportunity-title" required minLength={2} maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="form-input" />
        </Field>
        <Field label="Email de destino" id="opportunity-email">
          <input id="opportunity-email" data-testid="opportunity-email" type="email" required maxLength={255} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="form-input" />
        </Field>
        <Field label="Contacto" id="opportunity-contact">
          <select id="opportunity-contact" value={form.contactId} onChange={(event) => setForm({ ...form, contactId: event.target.value })} className="form-input">
            <option value="">Organismo en general</option>
            {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name}</option>)}
          </select>
        </Field>
        <Field label="Descripción" id="opportunity-description">
          <textarea id="opportunity-description" minLength={2} maxLength={2000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="form-input" />
          <span className="mt-1 block text-xs text-ink-muted">Opcional. Si escribís algo, usá al menos 2 caracteres.</span>
        </Field>
        <Field label="Monto estimado (opcional)" id="opportunity-amount"><input id="opportunity-amount" data-testid="opportunity-amount" type="number" min="0" step="0.01" value={form.estimatedAmount} onChange={(event) => setForm({ ...form, estimatedAmount: event.target.value })} className="form-input" /></Field>
        <Field label="Moneda" id="opportunity-currency"><select id="opportunity-currency" value={form.currencyCode} onChange={(event) => setForm({ ...form, currencyCode: event.target.value })} className="form-input"><option value="ARS">ARS</option><option value="USD">USD</option></select></Field>
        <Field label="Probabilidad (%)" id="opportunity-probability"><input id="opportunity-probability" type="number" min="0" max="100" step="1" value={form.probability} onChange={(event) => setForm({ ...form, probability: event.target.value })} className="form-input" /></Field>
        <Field label="Cierre estimado" id="opportunity-close-date"><input id="opportunity-close-date" type="date" value={form.expectedCloseOn} onChange={(event) => setForm({ ...form, expectedCloseOn: event.target.value })} className="form-input" /></Field>
        {createOpportunity.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{createOpportunity.error.message}</p>}
        <button data-testid="save-opportunity" type="submit" disabled={createOpportunity.isPending} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start">Crear oportunidad</button>
      </form>
    </article>
  )
}
