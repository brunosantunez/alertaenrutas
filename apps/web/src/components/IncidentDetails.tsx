"use client"

import type { Actor } from "@alerta/api"
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { incidentKindsByProfile, incidentStatusLabels, isTerminalIncidentStatus, type IncidentKind, type IncidentStatus } from "@alerta/shared"
import { useState } from "react"
import { readIncidentPhotoError } from "@/lib/incident-photo-error"
import { useTRPC } from "@/lib/trpc"
import { DetailSkeleton, InlineSpinner } from "./LoadingStates"

export function IncidentDetails({ actor, id }: { actor: Actor; id: string }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const incident = useQuery(trpc.incidents.get.queryOptions({ id }))
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoDescription, setPhotoDescription] = useState<string>("")
  const [uploading, setUploading] = useState<boolean>(false)
  const [organizationId, setOrganizationId] = useState<string>("")
  const [feedback, setFeedback] = useState<string>("")

  async function refreshIncident(): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: trpc.incidents.get.queryKey({ id }) }),
      queryClient.invalidateQueries({ queryKey: trpc.incidents.list.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.incidents.dispatchQueue.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.incidents.mapPoints.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.incidents.summary.queryKey() }),
    ])
  }

  const assign = useMutation(trpc.incidents.assign.mutationOptions({
    onSuccess: async () => { setFeedback("Organismo asignado."); await refreshIncident() },
  }))
  const claim = useMutation(trpc.incidents.claim.mutationOptions({
    onSuccess: async () => { setFeedback("Asignación tomada."); await refreshIncident() },
  }))
  const updateStatus = useMutation(trpc.incidents.updateStatus.mutationOptions({
    onSuccess: async () => { setFeedback("Estado actualizado."); await refreshIncident() },
  }))

  async function uploadPhoto(): Promise<void> {
    if (!photo) return
    setFeedback("")
    setUploading(true)
    try {
      const form = new FormData()
      form.append("photo", photo)
      form.append("description", photoDescription)
      const response = await fetch(`/api/incidents/${id}/photos`, { method: "POST", body: form })
      if (!response.ok) throw new Error(`No se pudo guardar la foto (${response.status}): ${await readIncidentPhotoError(response)}`)
      setPhoto(null)
      setPhotoDescription("")
      setFeedback("Foto agregada.")
      await refreshIncident()
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Error inesperado al cargar la foto")
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      {incident.isPending && <DetailSkeleton />}
      {incident.error && <p role="alert" className="text-sm text-danger">{incident.error.message}</p>}
      {incident.data && (
        <>
          <p className="text-xs font-bold uppercase tracking-wider text-fern">AR-{incident.data.number} · {incident.data.district.name}</p>
          <h3 className="mt-2 text-xl font-bold">{incident.data.title}</h3>
          <p className="mt-2 text-sm text-ink-muted">{incident.data.incidentType.name} · {incident.data.location}</p>
          {incident.data.route && <p className="mt-1 text-sm text-ink-muted">{incident.data.route}{incident.data.kilometer !== null ? ` · km ${incident.data.kilometer}` : ""}</p>}
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6">{incident.data.description}</p>
          <p className="mt-4 text-sm"><strong>Estado:</strong> {incidentStatusLabels[incident.data.status]} · <strong>Organismo:</strong> {incident.data.assignedOrganization?.name ?? "Sin asignar"} · <strong>Responsable:</strong> {incident.data.assignedUser?.name ?? "Sin asignar"}</p>
          {actor.role === "CITIZEN" && (incident.data.status === "DISMISSED" || incident.data.status === "DUPLICATE") && <div className="mt-4 rounded-xl border border-sage bg-mist p-4 text-sm text-pine"><strong>¡Gracias por su reporte!</strong> {incident.data.publicReason}{incident.data.duplicateOf && <span> Lo vinculamos con AR-{incident.data.duplicateOf.number} para su atención interna.</span>}</div>}
          {actor.role !== "CITIZEN" && incident.data.publicReason && <p className="mt-3 rounded-xl bg-mist p-4 text-sm text-pine"><strong>Motivo público:</strong> {incident.data.publicReason}{incident.data.duplicateOf && ` · Original AR-${incident.data.duplicateOf.number}`}</p>}
          {incident.data.latitude !== null && incident.data.longitude !== null && <a className="mt-2 inline-block text-sm font-semibold text-pine underline" href={`https://www.openstreetmap.org/?mlat=${incident.data.latitude}&mlon=${incident.data.longitude}#map=15/${incident.data.latitude}/${incident.data.longitude}`} target="_blank" rel="noreferrer">Abrir coordenadas en el mapa</a>}
          {feedback && <p role="status" className="mt-4 text-sm font-semibold text-pine">{feedback}</p>}
          {(assign.error || claim.error || updateStatus.error) && <p role="alert" className="mt-4 text-sm text-danger">{assign.error?.message ?? claim.error?.message ?? updateStatus.error?.message}</p>}

          {actor.role === "SUPER_ADMIN" && !isTerminalIncidentStatus(incident.data.status) && (
            <AdminAssignment id={id} incidentKind={incident.data.incidentType.code} districtId={incident.data.districtId} organizationId={organizationId} setOrganizationId={setOrganizationId} pending={assign.isPending} submit={() => assign.mutate({ id, organizationId, note: null })} />
          )}
          {actor.role === "SUPER_ADMIN" && !isTerminalIncidentStatus(incident.data.status) && <AdminDisposition id={id} districtId={incident.data.districtId} onSaved={refreshIncident} />}
          {actor.role === "ORGANIZATION_USER" && !isTerminalIncidentStatus(incident.data.status) && !incident.data.assignedUser && (
            <button type="button" onClick={() => claim.mutate({ id })} disabled={claim.isPending} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-pine hover:bg-mist disabled:opacity-60">{claim.isPending && <InlineSpinner />}Tomar asignación</button>
          )}
          {actor.role === "ORGANIZATION_USER" && !isTerminalIncidentStatus(incident.data.status) && incident.data.assignedUserId !== actor.id && <p className="mt-4 text-sm text-ink-muted">Solo el responsable que tomó la asignación puede avanzar el estado.</p>}
          {actor.role !== "CITIZEN" && !isTerminalIncidentStatus(incident.data.status) && (actor.role === "SUPER_ADMIN" || incident.data.assignedUserId === actor.id) && (
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <span className="text-sm font-bold">Siguiente estado</span>
              {nextStatus(incident.data.status) && <button type="button" data-testid="advance-incident-status" onClick={() => updateStatus.mutate({ id, status: nextStatus(incident.data.status) as IncidentStatus, note: null })} disabled={updateStatus.isPending} className="inline-flex items-center gap-2 rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{updateStatus.isPending && <InlineSpinner />}{incidentStatusLabels[nextStatus(incident.data.status) as IncidentStatus]}</button>}
            </div>
          )}

          <div className="mt-6 border-t border-line pt-5">
            <h4 className="font-bold">Fotografías ({incident.data.photos.length}/3)</h4>
            <div className="mt-3 flex flex-wrap gap-3">
              {incident.data.photos.map((item) => <a key={item.id} href={`/api/incidents/photos/${item.id}`} target="_blank" rel="noreferrer" className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-pine underline">{item.description ?? item.originalName}</a>)}
              {incident.data.photos.length === 0 && <p className="text-sm text-ink-muted">Sin fotos.</p>}
            </div>
            {incident.data.photos.length < 3 && !isTerminalIncidentStatus(incident.data.status) && (actor.role !== "ORGANIZATION_USER" || incident.data.assignedUserId === actor.id) && <div className="mt-4 flex flex-wrap items-center gap-2"><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Nueva foto" onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} className="form-input max-w-xs" /><input aria-label="Descripción de la nueva foto" maxLength={255} value={photoDescription} onChange={(event) => setPhotoDescription(event.target.value)} placeholder="Descripción (opcional)" className="form-input max-w-xs" /><button type="button" onClick={uploadPhoto} disabled={!photo || uploading} className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm font-bold text-pine disabled:opacity-60">{uploading && <InlineSpinner />}Agregar foto</button></div>}
          </div>

          <div className="mt-6 grid gap-5 border-t border-line pt-5 lg:grid-cols-2">
            <div><h4 className="font-bold">Historial de estados</h4><div className="mt-2 divide-y divide-line">{incident.data.statusHistory.map((item) => <p key={item.id} className="py-2 text-sm text-ink-muted">{incidentStatusLabels[item.toStatus]} · {actor.role === "CITIZEN" ? "Equipo de atención" : item.changedBy.name} · {new Date(item.createdAt).toLocaleString("es-AR")}{actor.role !== "CITIZEN" && item.note ? ` · ${item.note}` : ""}</p>)}</div></div>
            {actor.role !== "CITIZEN" && <div><h4 className="font-bold">Historial de asignaciones</h4><div className="mt-2 divide-y divide-line">{incident.data.assignments.map((item) => <p key={item.id} className="py-2 text-sm text-ink-muted">{item.organization.name}{item.assignedUser ? ` · ${item.assignedUser.name}` : ""} · {item.assignedBy.name} · {new Date(item.createdAt).toLocaleString("es-AR")}</p>)}{incident.data.assignments.length === 0 && <p className="py-2 text-sm text-ink-muted">Sin asignaciones.</p>}</div></div>}
          </div>
        </>
      )}
    </section>
  )
}

function nextStatus(status: IncidentStatus): IncidentStatus | null {
  if (status === "PENDING") return "REVIEWING"
  if (status === "REVIEWING") return "IN_PROGRESS"
  if (status === "IN_PROGRESS") return "RESOLVED"
  return null
}

function AdminAssignment({ id, incidentKind, districtId, organizationId, setOrganizationId, pending, submit }: {
  id: string
  incidentKind: IncidentKind
  districtId: string
  organizationId: string
  setOrganizationId: (value: string) => void
  pending: boolean
  submit: () => void
}) {
  const trpc = useTRPC()
  const organizations = useQuery(trpc.organizations.list.queryOptions())
  const eligible = organizations.data?.filter((organization) => organization.status === "ACTIVE" && organization.profile && incidentKindsByProfile[organization.profile].includes(incidentKind) && organization.districts.some((coverage) => coverage.districtId === districtId)) ?? []
  return (
    <div className="mt-5 flex flex-wrap items-end gap-3 border-t border-line pt-5">
      <label className="text-sm font-bold">Derivar a organismo
        <select data-testid={`assign-organization-${id}`} value={organizationId} onChange={(event) => setOrganizationId(event.target.value)} className="form-input mt-2 min-w-52">
          <option value="">Seleccionar organismo</option>
          {eligible.map((organization) => <option key={organization.id} value={organization.id}>{organization.name}</option>)}
        </select>
      </label>
      <button type="button" onClick={submit} disabled={!organizationId || pending} className="inline-flex items-center gap-2 rounded-xl bg-pine px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{pending && <InlineSpinner />}Derivar</button>
      {organizations.error && <p role="alert" className="text-sm text-danger">{organizations.error.message}</p>}
    </div>
  )
}

function AdminDisposition({ id, districtId, onSaved }: { id: string; districtId: string; onSaved: () => Promise<void> }) {
  const trpc = useTRPC()
  const candidates = useInfiniteQuery(trpc.incidents.list.infiniteQueryOptions({ districtId }, { getNextPageParam: (page) => page.nextCursor }))
  const [status, setStatus] = useState<"DISMISSED" | "DUPLICATE">("DISMISSED")
  const [publicReason, setPublicReason] = useState<string>("")
  const [duplicateOfId, setDuplicateOfId] = useState<string>("")
  const [note, setNote] = useState<string>("")
  const [feedback, setFeedback] = useState<string>("")
  const dispose = useMutation(trpc.incidents.dispose.mutationOptions({
    onSuccess: async () => { setFeedback("Reporte cerrado y resultado publicado."); await onSaved() },
  }))
  const originals = candidates.data?.pages.flatMap((page) => page.items).filter((item) => item.id !== id && item.status !== "DISMISSED" && item.status !== "DUPLICATE") ?? []

  return <form onSubmit={(event) => { event.preventDefault(); setFeedback(""); dispose.mutate({ id, status, publicReason, duplicateOfId: status === "DUPLICATE" ? duplicateOfId : null, note: note.trim() || null }) }} className="mt-5 space-y-3 border-t border-line pt-5">
    <h4 className="font-bold text-pine">Cerrar desde despacho</h4>
    <p className="text-xs text-ink-muted">El ciudadano verá «¡Gracias por su reporte!» seguido del motivo público. La nota interna queda solo en el historial operativo.</p>
    <select data-testid="incident-disposition" aria-label="Resultado del despacho" value={status} onChange={(event) => setStatus(event.target.value as "DISMISSED" | "DUPLICATE")} className="form-input"><option value="DISMISSED">Descartar reporte</option><option value="DUPLICATE">Marcar como duplicado</option></select>
    {status === "DUPLICATE" && <><select data-testid="duplicate-original" aria-label="Reporte original" required value={duplicateOfId} onChange={(event) => setDuplicateOfId(event.target.value)} className="form-input"><option value="">Seleccionar reporte original</option>{originals.map((item) => <option key={item.id} value={item.id}>AR-{item.number} · {item.title}</option>)}</select>{candidates.hasNextPage && <button type="button" disabled={candidates.isFetchingNextPage} onClick={() => void candidates.fetchNextPage()} className="text-xs font-bold text-fern disabled:opacity-60">Cargar más reportes originales</button>}</>}
    <textarea data-testid="disposition-public-reason" aria-label="Motivo público" required minLength={5} maxLength={500} value={publicReason} onChange={(event) => setPublicReason(event.target.value)} placeholder="Explicá brevemente el resultado al ciudadano" className="form-input min-h-20" />
    <textarea aria-label="Nota interna de despacho" minLength={2} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Nota interna (opcional)" className="form-input min-h-20" />
    {candidates.error && <p role="alert" className="text-sm text-danger">{candidates.error.message}</p>}
    {dispose.error && <p role="alert" className="text-sm text-danger">{dispose.error.message}</p>}
    {feedback && <p role="status" className="text-sm text-success">{feedback}</p>}
    <button type="submit" data-testid="save-incident-disposition" disabled={dispose.isPending || (status === "DUPLICATE" && !duplicateOfId)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-bold text-pine disabled:opacity-60">{dispose.isPending ? "Guardando..." : "Confirmar cierre"}</button>
  </form>
}
