"use client"

import type { Actor } from "@alerta/api"
import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import { incidentSeverityLabels, incidentSeverities, incidentStatusLabels, incidentStatuses, type IncidentSeverity, type IncidentStatus } from "@alerta/shared"
import { useState } from "react"
import { useTRPC } from "@/lib/trpc"
import { IncidentDetails } from "./IncidentDetails"
import { IncidentReportForm } from "./IncidentReportForm"
import { ListSkeleton } from "./LoadingStates"

export function IncidentsView({ actor }: { actor: Actor }) {
  const trpc = useTRPC()
  const [districtId, setDistrictId] = useState<string>("")
  const [incidentTypeId, setIncidentTypeId] = useState<string>("")
  const [status, setStatus] = useState<IncidentStatus | "">("")
  const [severity, setSeverity] = useState<IncidentSeverity | "">("")
  const [search, setSearch] = useState<string>("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState<boolean>(false)
  const districts = useQuery(trpc.incidentCatalog.districts.queryOptions())
  const types = useQuery(trpc.incidentCatalog.types.queryOptions())
  const filters = {
    districtId: districtId || undefined,
    incidentTypeId: incidentTypeId || undefined,
    status: status || undefined,
    severity: severity || undefined,
    search: search.trim() || undefined,
  }
  const incidents = useInfiniteQuery(trpc.incidents.list.infiniteQueryOptions(filters, { getNextPageParam: (page) => page.nextCursor }))
  const items = incidents.data?.pages.flatMap((page) => page.items) ?? []
  const pending = useQuery({ ...trpc.incidents.dispatchQueue.queryOptions(filters), enabled: actor.role === "SUPER_ADMIN" })

  return (
    <>
      <div className="road-hero mb-7 flex flex-wrap items-end justify-between gap-5 rounded-3xl p-7 text-white sm:p-9">
        <div><p className="mb-2 text-xs font-bold uppercase tracking-[0.24em] text-amber-300">Centro de despacho / 01</p><h2 className="text-3xl font-black tracking-tight sm:text-4xl">Alertas viales</h2><p className="mt-3 max-w-xl text-sm text-slate-200">Incidentes visibles para tu organismo y perfil operativo.</p></div>
        {actor.role === "SUPER_ADMIN" && <button type="button" onClick={() => setShowForm((current) => !current)} className="road-action rounded-xl px-5 py-3 text-sm font-bold">{showForm ? "Cerrar formulario" : "+ Nueva alerta"}</button>}
      </div>
      {showForm && actor.role === "SUPER_ADMIN" && <div className="mb-6"><IncidentReportForm /></div>}
      {actor.role === "SUPER_ADMIN" && <section className="mb-6 rounded-2xl border border-amber-200 bg-[#fff8ed] p-5 shadow-card" aria-label="Bandeja de pendientes">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-amber-700">Prioridad de despacho</p><h3 className="mt-1 text-xl font-bold text-slate-900">Bandeja de pendientes</h3></div><span className="rounded-full bg-amber-200 px-3 py-1 text-sm font-bold text-amber-950">{pending.data?.total ?? "…"} por revisar</span></div>
        <p className="mt-2 text-sm text-ink-muted">Ordenadas por gravedad y, dentro de cada nivel, por antigüedad. Abrí una ficha para derivar, descartar o vincular un duplicado.</p>
        {pending.data?.total === 0 && <p className="mt-4 text-sm text-ink-muted">No hay reportes pendientes para estos filtros.</p>}
        {pending.error && <p role="alert" className="mt-4 text-sm text-danger">{pending.error.message}</p>}
        <div className="mt-4 grid gap-2 md:grid-cols-2">{pending.data?.items.map((item) => <button key={item.id} type="button" data-testid={`dispatch-${item.id}`} onClick={() => setSelectedId(item.id)} className={`road-card rounded-xl border p-4 text-left ${selectedId === item.id ? "border-amber-500 bg-amber-100" : "border-amber-200 bg-white"}`}><span className="text-xs font-bold text-amber-800">AR-{item.number} · {incidentSeverityLabels[item.severity]}</span><strong className="mt-1 block text-sm text-ink">{item.title}</strong><span className="mt-1 block text-xs text-ink-muted">{item.district.name} · {new Date(item.createdAt).toLocaleString("es-AR")}</span></button>)}</div>
        {(pending.data?.total ?? 0) > 12 && <p className="mt-3 text-xs text-amber-900">Se muestran las 12 alertas más urgentes. Usá los filtros o la lista para ver las demás.</p>}
      </section>}
      <section className="mb-5 grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:grid-cols-2 xl:grid-cols-5" aria-label="Filtros de alertas">
        <input data-testid="incident-search" aria-label="Buscar alertas" placeholder="Buscar título o lugar" value={search} onChange={(event) => setSearch(event.target.value)} className="form-input" />
        <select aria-label="Filtrar por distrito" value={districtId} onChange={(event) => setDistrictId(event.target.value)} className="form-input"><option value="">Todos los distritos</option>{districts.data?.map((district) => <option key={district.id} value={district.id}>{district.name}</option>)}</select>
        <select aria-label="Filtrar por tipo" value={incidentTypeId} onChange={(event) => setIncidentTypeId(event.target.value)} className="form-input"><option value="">Todos los tipos</option>{types.data?.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select>
        <select aria-label="Filtrar por estado" value={status} onChange={(event) => setStatus(event.target.value as IncidentStatus | "")} className="form-input"><option value="">Todos los estados</option>{incidentStatuses.map((value) => <option key={value} value={value}>{incidentStatusLabels[value]}</option>)}</select>
        <select aria-label="Filtrar por gravedad" value={severity} onChange={(event) => setSeverity(event.target.value as IncidentSeverity | "")} className="form-input"><option value="">Todas las gravedades</option>{incidentSeverities.map((value) => <option key={value} value={value}>{incidentSeverityLabels[value]}</option>)}</select>
      </section>
      {(districts.error || types.error || incidents.error) && <p role="alert" className="mb-5 text-sm text-danger">{districts.error?.message ?? types.error?.message ?? incidents.error?.message}</p>}
      {incidents.isPending && <ListSkeleton />}
      {items.length === 0 && !incidents.isPending && !incidents.error && <p className="rounded-2xl border border-dashed border-sage bg-white p-8 text-center text-sm text-ink-muted">No hay alertas para estos filtros.</p>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,0.9fr)]">
        <section className="space-y-3" aria-label="Lista de alertas">
          {items.map((incident) => (
            <button key={incident.id} type="button" data-testid={`incident-${incident.id}`} onClick={() => setSelectedId(incident.id)} className={`road-card w-full rounded-2xl border bg-white p-5 text-left shadow-card ${selectedId === incident.id ? "border-amber-500" : "border-line"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold text-fern">AR-{incident.number} · {incident.incidentType.name}</span><span className="rounded-full bg-mist px-3 py-1 text-xs font-bold text-pine">{incidentStatusLabels[incident.status]}</span></div>
              <h3 className="mt-2 text-lg font-bold">{incident.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{incident.location} · {incident.district.name}</p>
              <p className="mt-2 text-xs text-ink-faint">{incidentSeverityLabels[incident.severity]} · {incident.assignedOrganization?.name ?? "Sin asignar"} · {new Date(incident.createdAt).toLocaleString("es-AR")}</p>
            </button>
          ))}
          {incidents.hasNextPage && <button type="button" data-testid="load-more-incidents" disabled={incidents.isFetchingNextPage} onClick={() => void incidents.fetchNextPage()} className="road-more w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-60">{incidents.isFetchingNextPage ? "Cargando..." : "Cargar más alertas ↓"}</button>}
        </section>
        <div>{selectedId ? <IncidentDetails key={selectedId} actor={actor} id={selectedId} /> : <div className="rounded-2xl border border-dashed border-sage bg-white p-8 text-sm text-ink-muted">Seleccioná una alerta para ver fotos, asignaciones e historial.</div>}</div>
      </div>
    </>
  )
}
