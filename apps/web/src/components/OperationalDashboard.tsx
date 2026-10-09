"use client"

import type { Actor } from "@alerta/api"
import { useQuery } from "@tanstack/react-query"
import { incidentSeverityLabels, incidentStatusLabels, isTerminalIncidentStatus } from "@alerta/shared"
import { useRouter } from "next/navigation"
import { useTRPC } from "@/lib/trpc"

export function OperationalDashboard({ actor }: { actor: Actor }) {
  const trpc = useTRPC()
  const router = useRouter()
  const incidents = useQuery(trpc.incidents.list.queryOptions({}))
  const alerts = incidents.data ?? []
  const active = alerts.filter((incident) => !isTerminalIncidentStatus(incident.status))
  const inProgress = alerts.filter((incident) => incident.status === "IN_PROGRESS")
  const assigned = alerts.filter((incident) => incident.assignedOrganizationId !== null && !isTerminalIncidentStatus(incident.status))

  return (
    <>
      <div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-widest text-fern">Panel operativo</p><h2 className="text-2xl font-bold sm:text-3xl">Buen día, {actor.name}</h2><p className="mt-2 text-sm text-ink-muted">Resumen de incidentes visibles para tu cuenta.</p></div>
      {incidents.error && <p role="alert" className="mb-5 text-sm text-danger">{incidents.error.message}</p>}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Resumen operativo">
        {[
          { label: "Alertas activas", value: active.length },
          { label: "En atención", value: inProgress.length },
          { label: "Asignaciones pendientes", value: assigned.length },
          { label: "Alertas visibles", value: alerts.length },
        ].map((metric) => <article key={metric.label} className="rounded-2xl border border-line bg-white p-5 shadow-card"><p className="text-3xl font-bold text-pine">{incidents.isPending ? "…" : metric.value}</p><p className="mt-2 text-sm font-semibold">{metric.label}</p></article>)}
      </section>
      <section className="mt-7 grid gap-7 xl:grid-cols-[1fr_22rem]">
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-line px-5 py-4"><h3 className="font-bold">Alertas recientes</h3><button type="button" onClick={() => router.push("/alertas")} className="text-sm font-bold text-pine">Ver todas →</button></div>
          {alerts.length === 0 && !incidents.isPending && <p className="p-6 text-sm text-ink-muted">Aún no hay alertas visibles.</p>}
          <div className="divide-y divide-line">{alerts.slice(0, 5).map((incident) => <button key={incident.id} type="button" onClick={() => router.push("/alertas")} className="w-full px-5 py-4 text-left hover:bg-mist"><p className="font-semibold">AR-{incident.number} · {incident.title}</p><p className="mt-1 text-sm text-ink-muted">{incident.location} · {incidentStatusLabels[incident.status]} · {incidentSeverityLabels[incident.severity]}</p></button>)}</div>
        </div>
        <div><h3 className="mb-3 font-bold">Accesos rápidos</h3><div className="space-y-3">{[{ label: "Abrir alertas", path: "/alertas" }, { label: "Ver mapa", path: "/mapa" }, { label: "Revisar asignaciones", path: "/tareas" }].map((item) => <button key={item.path} type="button" onClick={() => router.push(item.path)} className="w-full rounded-2xl border border-line bg-white p-4 text-left text-sm font-bold text-pine shadow-card hover:bg-mist">{item.label} →</button>)}</div></div>
      </section>
    </>
  )
}
