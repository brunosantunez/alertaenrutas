"use client"

import type { Actor } from "@alerta/api"
import { useInfiniteQuery } from "@tanstack/react-query"
import { incidentStatusLabels } from "@alerta/shared"
import { useState } from "react"
import { useTRPC } from "@/lib/trpc"
import { IncidentDetails } from "./IncidentDetails"
import { ListSkeleton } from "./LoadingStates"

export function CitizenReportsView({ actor }: { actor: Actor }) {
  const trpc = useTRPC()
  const reports = useInfiniteQuery(trpc.incidents.list.infiniteQueryOptions({}, { getNextPageParam: (page) => page.nextCursor }))
  const items = reports.data?.pages.flatMap((page) => page.items) ?? []
  const [selectedId, setSelectedId] = useState<string | null>(null)

  return (
    <>
      <div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-widest text-fern">Seguimiento ciudadano</p><h2 className="text-2xl font-bold sm:text-3xl">Mis reportes</h2><p className="mt-2 text-sm text-ink-muted">Consultá el estado, las fotos y los cambios de tus alertas.</p></div>
      {reports.isPending && <ListSkeleton />}
      {reports.error && <p role="alert" className="text-sm text-danger">{reports.error.message}</p>}
      {items.length === 0 && !reports.isPending && !reports.error && <p className="rounded-2xl border border-dashed border-sage bg-white p-8 text-sm text-ink-muted">Todavía no registraste reportes.</p>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.9fr)]">
        <div className="space-y-3">{items.map((report) => <button key={report.id} type="button" data-testid={`my-report-${report.id}`} onClick={() => setSelectedId(report.id)} className="w-full rounded-2xl border border-line bg-white p-5 text-left shadow-card hover:border-sage"><p className="text-xs font-bold text-fern">AR-{report.number} · {report.incidentType.name}</p><h3 className="mt-2 font-bold">{report.title}</h3><p className="mt-1 text-sm text-ink-muted">{report.location} · {incidentStatusLabels[report.status]}</p>{report.publicReason && <p className="mt-2 text-sm text-pine"><strong>¡Gracias por su reporte!</strong> {report.publicReason}</p>}</button>)}{reports.hasNextPage && <button type="button" disabled={reports.isFetchingNextPage} onClick={() => void reports.fetchNextPage()} className="road-more w-full rounded-xl p-3 text-sm font-bold disabled:opacity-60">Cargar más reportes</button>}</div>
        <div>{selectedId && <IncidentDetails key={selectedId} actor={actor} id={selectedId} />}</div>
      </div>
    </>
  )
}
