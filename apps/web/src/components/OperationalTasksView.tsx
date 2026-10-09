"use client"

import type { Actor } from "@alerta/api"
import { useInfiniteQuery } from "@tanstack/react-query"
import { incidentSeverityLabels, incidentStatusLabels, isTerminalIncidentStatus } from "@alerta/shared"
import { useState } from "react"
import { useTRPC } from "@/lib/trpc"
import { IncidentDetails } from "./IncidentDetails"

export function OperationalTasksView({ actor }: { actor: Actor }) {
  const trpc = useTRPC()
  const incidents = useInfiniteQuery(trpc.incidents.list.infiniteQueryOptions({}, { getNextPageParam: (page) => page.nextCursor }))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const assigned = incidents.data?.pages.flatMap((page) => page.items).filter((incident) => incident.assignedOrganizationId !== null) ?? []
  const pending = assigned.filter((incident) => !isTerminalIncidentStatus(incident.status))

  return (
    <>
      <div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-widest text-fern">Plan de atención</p><h2 className="text-2xl font-bold sm:text-3xl">Asignaciones operativas</h2><p className="mt-2 text-sm text-ink-muted">Incidentes derivados a los organismos. El estado se actualiza desde la ficha.</p></div>
      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold text-pine">{pending.length}</p><p className="text-sm text-ink-muted">Pendientes cargadas</p></div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold text-pine">{assigned.length - pending.length}</p><p className="text-sm text-ink-muted">Cerradas cargadas</p></div>
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-2xl font-bold text-pine">{assigned.length}</p><p className="text-sm text-ink-muted">Asignadas cargadas</p></div>
      </section>
      {incidents.isPending && <p className="text-sm text-ink-muted">Cargando asignaciones...</p>}
      {incidents.error && <p role="alert" className="text-sm text-danger">{incidents.error.message}</p>}
      {assigned.length === 0 && !incidents.isPending && <p className="rounded-2xl border border-dashed border-sage bg-white p-8 text-sm text-ink-muted">Todavía no hay incidentes asignados.</p>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.9fr)]">
        <div className="space-y-3">{assigned.map((incident) => <button key={incident.id} type="button" onClick={() => setSelectedId(incident.id)} className="w-full rounded-2xl border border-line bg-white p-5 text-left shadow-card hover:border-sage"><p className="text-xs font-bold text-fern">AR-{incident.number} · {incident.assignedOrganization?.name}</p><h3 className="mt-2 font-bold">{incident.title}</h3><p className="mt-1 text-sm text-ink-muted">{incident.location} · {incidentStatusLabels[incident.status]} · {incidentSeverityLabels[incident.severity]}</p></button>)}{incidents.hasNextPage && <button type="button" disabled={incidents.isFetchingNextPage} onClick={() => void incidents.fetchNextPage()} className="road-more w-full rounded-xl p-3 text-sm font-bold disabled:opacity-60">Cargar más asignaciones</button>}</div>
        <div>{selectedId && <IncidentDetails key={selectedId} actor={actor} id={selectedId} />}</div>
      </div>
    </>
  )
}
