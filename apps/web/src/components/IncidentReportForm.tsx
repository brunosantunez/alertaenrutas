"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { incidentSeverityLabels, incidentSeverities, type IncidentSeverity } from "@alerta/shared"
import { useState, type FormEvent } from "react"
import { readIncidentPhotoError } from "@/lib/incident-photo-error"
import { useTRPC } from "@/lib/trpc"
import { Field } from "./Field"
import { InlineSpinner } from "./LoadingStates"

type ReportForm = {
  districtId: string
  incidentTypeId: string
  title: string
  description: string
  location: string
  route: string
  kilometer: string
  latitude: number | null
  longitude: number | null
  severity: IncidentSeverity
}

const emptyForm: ReportForm = {
  districtId: "",
  incidentTypeId: "",
  title: "",
  description: "",
  location: "",
  route: "",
  kilometer: "",
  latitude: null,
  longitude: null,
  severity: "MEDIUM",
}

export function IncidentReportForm() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const districts = useQuery(trpc.incidentCatalog.districts.queryOptions())
  const types = useQuery(trpc.incidentCatalog.types.queryOptions())
  const createIncident = useMutation(trpc.incidents.create.mutationOptions())
  const [form, setForm] = useState<ReportForm>(emptyForm)
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoDescription, setPhotoDescription] = useState<string>("")
  const [createdNumber, setCreatedNumber] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<string>("")
  const [locating, setLocating] = useState<boolean>(false)

  function useLocation(): void {
    if (!navigator.geolocation) {
      setFeedback("Este navegador no ofrece geolocalización. Indicá la ubicación manualmente.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setForm((current) => ({ ...current, latitude: position.coords.latitude, longitude: position.coords.longitude }))
        setLocating(false)
      },
      (error) => {
        setFeedback(`No se pudo obtener la ubicación GPS: ${error.message}. Indicá la ubicación manualmente.`)
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  async function submitReport(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setFeedback("")
    try {
      const incident = await createIncident.mutateAsync({
        ...form,
        route: form.route.trim() || null,
        kilometer: form.kilometer.trim() || null,
      })
      setCreatedNumber(incident.number)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: trpc.incidents.list.queryKey() }),
        queryClient.invalidateQueries({ queryKey: trpc.incidents.dispatchQueue.queryKey() }),
        queryClient.invalidateQueries({ queryKey: trpc.incidents.mapPoints.queryKey() }),
        queryClient.invalidateQueries({ queryKey: trpc.incidents.summary.queryKey() }),
      ])
      if (photo) {
        const body = new FormData()
        body.append("photo", photo)
        body.append("description", photoDescription)
        const response = await fetch(`/api/incidents/${incident.id}/photos`, { method: "POST", body })
        if (!response.ok) {
          const detail = await readIncidentPhotoError(response)
          throw new Error(`El reporte AR-${incident.number} se guardó, pero la foto falló (${response.status}): ${detail}`)
        }
      }
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Error inesperado al registrar el reporte")
    }
  }

  if (createdNumber !== null) {
    return (
      <section className="rounded-2xl border border-line bg-white p-7 text-center shadow-card">
        <p className="text-xs font-bold uppercase tracking-widest text-fern">Reporte registrado</p>
        <h2 className="mt-3 text-3xl font-bold text-pine">AR-{createdNumber}</h2>
        <p className="mt-2 text-sm text-ink-muted">Guardá este número para identificar el incidente.</p>
        {feedback && <p role="alert" className="mt-4 text-sm text-danger">{feedback}</p>}
        <button type="button" onClick={() => { setForm(emptyForm); setPhoto(null); setPhotoDescription(""); setCreatedNumber(null); setFeedback("") }} className="mt-6 rounded-xl bg-pine px-5 py-3 text-sm font-bold text-white">Registrar otro</button>
      </section>
    )
  }

  return (
    <form data-testid="incident-report-form" onSubmit={submitReport} className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
      <h2 className="text-xl font-bold">Nuevo reporte</h2>
      <p className="mt-1 text-sm text-ink-muted">Describí el incidente y elegí su distrito. La foto es opcional.</p>
      {districts.error && <p role="alert" className="mt-4 text-sm text-danger">{districts.error.message}</p>}
      {types.error && <p role="alert" className="mt-4 text-sm text-danger">{types.error.message}</p>}
      {districts.data?.length === 0 && <p role="status" className="mt-4 text-sm text-caution">No hay distritos activos. Creá o activá uno en Administración para enviar el reporte.</p>}
      {types.data?.length === 0 && <p role="status" className="mt-4 text-sm text-caution">No hay tipos de incidente activos. Creá o activá uno en Administración para enviar el reporte.</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="Distrito" id="report-district">
          <select id="report-district" data-testid="report-district" required value={form.districtId} onChange={(event) => setForm({ ...form, districtId: event.target.value })} className="form-input">
            <option value="">Seleccionar distrito</option>
            {districts.data?.map((district) => <option key={district.id} value={district.id}>{district.name}</option>)}
          </select>
        </Field>
        <Field label="Tipo de incidente" id="report-type">
          <select id="report-type" data-testid="report-type" required value={form.incidentTypeId} onChange={(event) => setForm({ ...form, incidentTypeId: event.target.value })} className="form-input">
            <option value="">Seleccionar tipo</option>
            {types.data?.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
          </select>
        </Field>
        <Field label="Título" id="report-title">
          <input id="report-title" data-testid="report-title" required minLength={2} maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="form-input" />
        </Field>
        <Field label="Gravedad estimada" id="report-severity">
          <select id="report-severity" value={form.severity} onChange={(event) => setForm({ ...form, severity: event.target.value as IncidentSeverity })} className="form-input">
            {incidentSeverities.map((severity) => <option key={severity} value={severity}>{incidentSeverityLabels[severity]}</option>)}
          </select>
        </Field>
        <Field label="Ruta, kilómetro o referencia" id="report-location">
          <input id="report-location" data-testid="report-location" required minLength={3} maxLength={255} value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} className="form-input" />
        </Field>
        <Field label="Ruta (opcional)" id="report-route"><input id="report-route" data-testid="report-route" required={Boolean(form.kilometer.trim())} maxLength={50} value={form.route} onChange={(event) => setForm({ ...form, route: event.target.value })} placeholder="Ej. RN 12" className="form-input" />{form.kilometer.trim() && <span className="mt-1 block text-xs text-ink-muted">Obligatoria si indicás un kilómetro.</span>}</Field>
        <Field label="Kilómetro (opcional)" id="report-kilometer"><input id="report-kilometer" data-testid="report-kilometer" type="number" min="0" max="999999.99" step="0.01" value={form.kilometer} onChange={(event) => setForm({ ...form, kilometer: event.target.value })} placeholder="Ej. 1432.5" className="form-input" /></Field>
        <div className="flex flex-col justify-end">
          <button type="button" onClick={useLocation} disabled={locating} className="rounded-xl border border-line px-4 py-3 text-sm font-bold text-pine hover:bg-mist disabled:opacity-60">{locating ? "Obteniendo GPS..." : "Agregar coordenadas GPS"}</button>
          {form.latitude !== null && <p className="mt-1 text-xs text-ink-faint">{form.latitude.toFixed(5)}, {form.longitude?.toFixed(5)}</p>}
        </div>
        <Field label="Descripción" id="report-description">
          <textarea id="report-description" data-testid="report-description" required minLength={10} maxLength={4000} rows={4} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="form-input" />
        </Field>
        <Field label="Foto (JPEG, PNG o WebP, hasta 5 MB)" id="report-photo">
          <input id="report-photo" data-testid="report-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} className="form-input" />
        </Field>
        {photo && <Field label="Descripción de la foto (opcional)" id="report-photo-description"><input id="report-photo-description" maxLength={255} value={photoDescription} onChange={(event) => setPhotoDescription(event.target.value)} className="form-input" /></Field>}
      </div>
      {feedback && <p role="alert" className="mt-4 text-sm text-danger">{feedback}</p>}
      <button data-testid="save-report" type="submit" disabled={createIncident.isPending || districts.data?.length === 0 || types.data?.length === 0} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-pine px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{createIncident.isPending && <InlineSpinner />}{createIncident.isPending ? "Guardando reporte" : "Enviar reporte"}</button>
    </form>
  )
}
