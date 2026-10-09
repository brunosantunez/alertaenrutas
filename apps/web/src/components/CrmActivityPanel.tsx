"use client"

import { useQuery } from "@tanstack/react-query"
import { useTRPC } from "@/lib/trpc"
import { InteractionsPanel } from "./InteractionsPanel"
import { OpportunitiesPanel } from "./OpportunitiesPanel"
import { FollowUpTasksPanel } from "./FollowUpTasksPanel"

export type ContactOption = { id: string; name: string }

export function CrmActivityPanel({ organizationId }: { organizationId: string }) {
  const trpc = useTRPC()
  const contacts = useQuery(trpc.contacts.list.queryOptions({ organizationId }))
  const contactOptions: ContactOption[] = contacts.data?.filter((contact) => contact.status === "ACTIVE").map(({ id, name, lastName }) => ({ id, name: [name, lastName].filter(Boolean).join(" ") })) ?? []

  return (
    <section className="mt-7 space-y-6" aria-label="Seguimiento CRM">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-fern">Seguimiento institucional</p>
        <h3 className="mt-2 text-xl font-bold">Actividad del organismo</h3>
        <p className="mt-1 text-sm text-ink-muted">Registrá conversaciones, oportunidades de colaboración y próximos pasos.</p>
      </div>
      {contacts.error && <p role="alert" className="text-sm text-danger">{contacts.error.message}</p>}
      <InteractionsPanel organizationId={organizationId} contacts={contactOptions} />
      <OpportunitiesPanel organizationId={organizationId} contacts={contactOptions} />
      <FollowUpTasksPanel organizationId={organizationId} contacts={contactOptions} />
    </section>
  )
}
