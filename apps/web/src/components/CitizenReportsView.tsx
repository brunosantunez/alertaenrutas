"use client"

import type { Actor } from "@alerta/api"
import { useQuery } from "@tanstack/react-query"
import { incidentStatusLabels } from "@alerta/shared"
import { useState } from "react"
import { useTRPC } from "@/lib/trpc"
import { IncidentDetails } from "./IncidentDetails"

export function CitizenReportsView({ actor }: { actor: Actor }) {
  const trpc = useTRPC()
  const reports = useQuery(trpc.incidents.list.queryOptions({}))
  const [selectedId, setSelectedId] = useState<string | null>(null)

  return (
    <>
      <div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-widest text-fern">Seguimiento ciudadano</p><h2 className="text-2xl font-bold sm:text-3xl">Mis reportes</h2><p className="mt-2 text-sm text-ink-muted">Consultá el estado, las fotos y los cambios de tus alertas.</p></div>
      {reports.isPending && <p className="text-sm text-ink-muted">Cargando reportes...</p>}
      {reports.error && <p role="alert" className="text-sm text-danger">{reports.error.message}</p>}
      {reports.data?.length === 0 && <p className="rounded-2xl border border-dashed border-sage bg-white p-8 text-sm text-ink-muted">Todavía no registraste reportes.</p>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.9fr)]">
        <div className="space-y-3">{reports.data?.map((report) => <button key={report.id} type="button" data-testid={`my-report-${report.id}`} onClick={() => setSelectedId(report.id)} className="w-full rounded-2xl border border-line bg-white p-5 text-left shadow-card hover:border-sage"><p className="text-xs font-bold text-fern">AR-{report.number} · {report.incidentType.name}</p><h3 className="mt-2 font-bold">{report.title}</h3><p className="mt-1 text-sm text-ink-muted">{report.location} · {incidentStatusLabels[report.status]}</p>{report.publicReason && <p className="mt-2 text-sm text-pine"><strong>¡Gracias por su reporte!</strong> {report.publicReason}</p>}</button>)}</div>
        <div>{selectedId && <IncidentDetails key={selectedId} actor={actor} id={selectedId} />}</div>
      </div>
    </>
  )
}
