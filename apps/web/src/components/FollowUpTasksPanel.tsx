"use client"

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useState, type FormEvent } from "react"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"
import type { ContactOption } from "./CrmActivityPanel"

type FollowUpPriority = "ROUTINE" | "HIGH" | "URGENT"
type TaskForm = {
  contactId: string
  opportunityId: string
  incidentId: string
  title: string
  description: string
  priority: FollowUpPriority
  dueAt: string
}

const emptyForm: TaskForm = { contactId: "", opportunityId: "", incidentId: "", title: "", description: "", priority: "ROUTINE", dueAt: "" }
const priorityLabels: Record<FollowUpPriority, string> = {
  ROUTINE: "Programada",
  HIGH: "Alta",
  URGENT: "Urgente",
}

export function FollowUpTasksPanel({ organizationId, contacts }: { organizationId: string; contacts: ContactOption[] }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const tasks = useQuery(trpc.followUpTasks.list.queryOptions({ organizationId }))
  const opportunities = useQuery(trpc.opportunities.list.queryOptions({ organizationId }))
  const incidents = useInfiniteQuery(trpc.incidents.list.infiniteQueryOptions({ assignedOrganizationId: organizationId }, { getNextPageParam: (page) => page.nextCursor }))
  const assignableIncidents = incidents.data?.pages.flatMap((page) => page.items) ?? []
  const [form, setForm] = useState<TaskForm>(emptyForm)
  const [feedback, setFeedback] = useState<string>("")

  async function refreshTasks(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: trpc.followUpTasks.list.queryKey({ organizationId }) })
  }

  const createTask = useMutation(trpc.followUpTasks.create.mutationOptions({
    onSuccess: async () => {
      setForm(emptyForm)
      setFeedback("Tarea de seguimiento creada.")
      await refreshTasks()
    },
  }))
  const updateStatus = useMutation(trpc.followUpTasks.updateStatus.mutationOptions({
    onSuccess: async () => {
      setFeedback("Estado de la tarea actualizado.")
      await refreshTasks()
    },
  }))

  function submitTask(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    setFeedback("")
    createTask.mutate({
      organizationId,
      contactId: form.contactId || null,
      opportunityId: form.opportunityId || null,
      incidentId: form.incidentId || null,
      title: form.title,
      description: form.description.trim() || null,
      priority: form.priority,
      dueAt: new Date(form.dueAt).toISOString(),
    })
  }

  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h4 className="text-lg font-bold">Tareas de seguimiento</h4>
      <p className="mt-1 text-sm text-ink-muted">Próximas acciones del CRM. Las tareas operativas de incidentes se gestionan en otra pantalla.</p>
      {feedback && <p role="status" className="mt-3 text-sm text-success">{feedback}</p>}
      {tasks.isPending && <p className="mt-4 text-sm text-ink-muted">Cargando tareas...</p>}
      {tasks.error && <p role="alert" className="mt-4 text-sm text-danger">{tasks.error.message}</p>}
      {tasks.data?.length === 0 && <p className="mt-4 text-sm text-ink-muted">Todavía no hay tareas de seguimiento.</p>}
      <div className="mt-4 divide-y divide-line">
        {tasks.data?.map((task) => (
          <div key={task.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start">
            <div className="text-sm">
              <strong className={task.status === "DONE" ? "text-ink-faint line-through" : ""}>{task.title}</strong>
              <p className="mt-1 text-ink-muted">{priorityLabels[task.priority]} · Vence: {new Date(task.dueAt).toLocaleString("es-AR")}</p>
              {task.description && <p className="mt-1 whitespace-pre-wrap text-ink-muted">{task.description}</p>}
              <p className="mt-1 text-xs text-ink-faint">{task.contact?.name ?? "Organismo en general"}{task.opportunity ? ` · ${task.opportunity.title}` : ""}{task.incident ? ` · AR-${task.incident.number}` : ""} · Responsable: {task.assignedTo.name}</p>
            </div>
            <button
              type="button"
              data-testid={`task-status-${task.id}`}
              disabled={updateStatus.isPending}
              onClick={() => updateStatus.mutate({ organizationId, id: task.id, status: task.status === "OPEN" ? "DONE" : "OPEN" })}
              className="rounded-lg border border-line bg-canvas px-3 py-2 text-xs font-bold text-pine hover:bg-mist disabled:opacity-60"
            >
              {task.status === "OPEN" ? "Completar" : "Reabrir"}
            </button>
          </div>
        ))}
      </div>
      {updateStatus.error && <p role="alert" className="text-sm text-danger">{updateStatus.error.message}</p>}
      <form data-testid="follow-up-task-form" onSubmit={submitTask} className="mt-5 grid gap-3 border-t border-line pt-5 sm:grid-cols-2">
        <Field label="Acción pendiente" id="task-title">
          <input id="task-title" data-testid="task-title" required minLength={2} maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="form-input" />
        </Field>
        <Field label="Vencimiento" id="task-due-at">
          <input id="task-due-at" data-testid="task-due-at" type="datetime-local" required value={form.dueAt} onChange={(event) => setForm({ ...form, dueAt: event.target.value })} className="form-input" />
        </Field>
        <Field label="Prioridad" id="task-priority">
          <select id="task-priority" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as FollowUpPriority })} className="form-input">
            {Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
        <Field label="Contacto" id="task-contact">
          <select id="task-contact" value={form.contactId} onChange={(event) => setForm({ ...form, contactId: event.target.value })} className="form-input">
            <option value="">Organismo en general</option>
            {contacts.map((contact) => <option key={contact.id} value={contact.id}>{contact.name}</option>)}
          </select>
        </Field>
        <Field label="Oportunidad" id="task-opportunity">
          <select id="task-opportunity" value={form.opportunityId} onChange={(event) => setForm({ ...form, opportunityId: event.target.value })} className="form-input">
            <option value="">Sin oportunidad asociada</option>
            {opportunities.data?.map((opportunity) => <option key={opportunity.id} value={opportunity.id}>{opportunity.title}</option>)}
          </select>
        </Field>
        <Field label="Alerta relacionada" id="task-incident"><select id="task-incident" value={form.incidentId} onChange={(event) => setForm({ ...form, incidentId: event.target.value })} className="form-input"><option value="">Sin alerta asociada</option>{assignableIncidents.map((incident) => <option key={incident.id} value={incident.id}>AR-{incident.number} · {incident.title}</option>)}</select>{incidents.hasNextPage && <button type="button" disabled={incidents.isFetchingNextPage} onClick={() => void incidents.fetchNextPage()} className="mt-2 text-xs font-bold text-fern disabled:opacity-60">Cargar más alertas</button>}</Field>
        <Field label="Descripción" id="task-description">
          <textarea id="task-description" minLength={2} maxLength={2000} rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="form-input" />
          <span className="mt-1 block text-xs text-ink-muted">Opcional. Si escribís algo, usá al menos 2 caracteres.</span>
        </Field>
        {opportunities.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{opportunities.error.message}</p>}
        {incidents.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{incidents.error.message}</p>}
        {createTask.error && <p role="alert" className="text-sm text-danger sm:col-span-2">{createTask.error.message}</p>}
        <button data-testid="save-follow-up-task" type="submit" disabled={createTask.isPending} className="rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2 sm:justify-self-start">Crear tarea</button>
      </form>
    </article>
  )
}
