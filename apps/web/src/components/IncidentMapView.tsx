"use client"

import type { Actor } from "@alerta/api"
import { useQuery } from "@tanstack/react-query"
import { incidentSeverities, incidentSeverityLabels, incidentStatuses, incidentStatusLabels, type IncidentSeverity, type IncidentStatus } from "@alerta/shared"
import { useEffect, useRef, useState } from "react"
import type * as Leaflet from "leaflet"
import { useTRPC } from "@/lib/trpc"
import { IncidentDetails } from "./IncidentDetails"
import { InlineSpinner } from "./LoadingStates"

type Point = { id: string; latitude: number; longitude: number; title: string; number: number; status: IncidentStatus; severity: IncidentSeverity }
type Bounds = { south: number; north: number; west: number; east: number }
const initialBounds: Bounds = { south: -28.4, north: -25.2, west: -56.5, east: -53.2 }

function supportedBounds(bounds: Leaflet.LatLngBounds): Bounds {
  const south = Math.max(-90, Math.min(90, bounds.getSouth()))
  const north = Math.max(-90, Math.min(90, bounds.getNorth()))
  const west = Math.max(-180, Math.min(180, bounds.getWest()))
  const east = Math.max(-180, Math.min(180, bounds.getEast()))
  return {
    south: south < north ? south : -90,
    north: south < north ? north : 90,
    west: west < east ? west : -180,
    east: west < east ? east : 180,
  }
}

function GeoMap({ points, onSelect, onBoundsChange }: { points: Point[]; onSelect: (id: string) => void; onBoundsChange: (bounds: Bounds) => void }) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Leaflet.Map | null>(null)
  const layerRef = useRef<Leaflet.LayerGroup | null>(null)
  const leafletRef = useRef<typeof Leaflet | null>(null)
  const selectRef = useRef(onSelect)
  const boundsRef = useRef(onBoundsChange)
  const [error, setError] = useState<string>("")
  const [ready, setReady] = useState<boolean>(false)

  useEffect(() => { selectRef.current = onSelect; boundsRef.current = onBoundsChange }, [onSelect, onBoundsChange])

  useEffect(() => {
    let cancelled = false
    void import("leaflet").then((leaflet) => {
      if (cancelled || !container.current) return
      const map = leaflet.map(container.current).setView([-26.8, -54.7], 7)
      mapRef.current = map
      leafletRef.current = leaflet
      layerRef.current = leaflet.layerGroup().addTo(map)
      leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map)
      map.on("moveend", () => {
        const bounds = map.getBounds()
        boundsRef.current(supportedBounds(bounds))
      })
      const bounds = map.getBounds()
      boundsRef.current(supportedBounds(bounds))
      setReady(true)
    }).catch((cause: Error) => { if (!cancelled) setError(`No se pudo cargar el mapa: ${cause.message}`) })
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; layerRef.current = null; leafletRef.current = null }
  }, [])

  useEffect(() => {
    const leaflet = leafletRef.current
    const layer = layerRef.current
    if (!ready || !leaflet || !layer) return
    layer.clearLayers()
    for (const point of points) {
        leaflet.circleMarker([point.latitude, point.longitude], {
          radius: 9,
          color: "#ffffff",
          weight: 2,
          fillColor: point.severity === "CRITICAL" ? "#b42318" : point.severity === "HIGH" ? "#c56d18" : "#237c53",
          fillOpacity: 1,
        }).addTo(layer).bindTooltip(`AR-${point.number}`).on("click", () => selectRef.current(point.id))
    }
  }, [points, ready])

  return <>
    {error && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    <div ref={container} data-testid="incident-map" aria-label="Mapa de alertas con coordenadas reales" className="h-[32rem] w-full rounded-2xl border border-line bg-map shadow-card" />
  </>
}

export function IncidentMapView({ actor }: { actor: Actor }) {
  const trpc = useTRPC()
  const [districtId, setDistrictId] = useState<string>("")
  const [incidentTypeId, setIncidentTypeId] = useState<string>("")
  const [status, setStatus] = useState<IncidentStatus | "">("")
  const [severity, setSeverity] = useState<IncidentSeverity | "">("")
  const [search, setSearch] = useState<string>("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [bounds, setBounds] = useState<Bounds>(initialBounds)
  const districts = useQuery(trpc.incidentCatalog.districts.queryOptions())
  const types = useQuery(trpc.incidentCatalog.types.queryOptions())
  const incidents = useQuery(trpc.incidents.mapPoints.queryOptions({
    bounds,
    districtId: districtId || undefined,
    incidentTypeId: incidentTypeId || undefined,
    status: status || undefined,
    severity: severity || undefined,
    search: search.trim() || undefined,
  }))
  const points: Point[] = incidents.data?.points.flatMap((incident) => incident.latitude === null || incident.longitude === null ? [] : [{ ...incident, latitude: incident.latitude, longitude: incident.longitude }]) ?? []

  return <>
    <div className="road-hero mb-7 rounded-3xl p-7 text-white sm:p-9"><p className="mb-2 text-xs font-bold uppercase tracking-[0.24em] text-amber-300">Cobertura territorial / 02</p><h2 className="text-3xl font-black tracking-tight sm:text-4xl">Mapa de incidencias</h2><p className="mt-3 max-w-xl text-sm text-slate-200">Explorá el territorio. Los puntos responden al área visible, a tus permisos y a los filtros activos.</p></div>
    <section className="mb-5 grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-card sm:grid-cols-2 xl:grid-cols-5" aria-label="Filtros del mapa">
      <input data-testid="map-search" aria-label="Buscar en el mapa" placeholder="Buscar título o lugar" value={search} onChange={(event) => setSearch(event.target.value)} className="form-input" />
      <select aria-label="Filtrar mapa por distrito" value={districtId} onChange={(event) => setDistrictId(event.target.value)} className="form-input"><option value="">Todos los distritos</option>{districts.data?.map((district) => <option key={district.id} value={district.id}>{district.name}</option>)}</select>
      <select aria-label="Filtrar mapa por tipo" value={incidentTypeId} onChange={(event) => setIncidentTypeId(event.target.value)} className="form-input"><option value="">Todos los tipos</option>{types.data?.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}</select>
      <select aria-label="Filtrar mapa por estado" value={status} onChange={(event) => setStatus(event.target.value as IncidentStatus | "")} className="form-input"><option value="">Todos los estados</option>{incidentStatuses.map((value) => <option key={value} value={value}>{incidentStatusLabels[value]}</option>)}</select>
      <select aria-label="Filtrar mapa por gravedad" value={severity} onChange={(event) => setSeverity(event.target.value as IncidentSeverity | "")} className="form-input"><option value="">Todas las gravedades</option>{incidentSeverities.map((value) => <option key={value} value={value}>{incidentSeverityLabels[value]}</option>)}</select>
    </section>
    {(districts.error || types.error || incidents.error) && <p role="alert" className="mb-4 text-sm text-danger">{districts.error?.message ?? types.error?.message ?? incidents.error?.message}</p>}
    {incidents.isPending && <p role="status" className="mb-4 inline-flex items-center gap-2 text-sm text-ink-muted"><InlineSpinner />Cargando coordenadas</p>}
    {points.length === 0 && !incidents.isPending && !incidents.error && <p className="mb-4 rounded-xl border border-dashed border-sage bg-white p-5 text-sm text-ink-muted">No hay alertas con coordenadas para estos filtros.</p>}
    {incidents.data?.truncated && <p role="status" className="mb-3 rounded-xl bg-amber-100 px-4 py-3 text-sm text-amber-950">Hay más de 200 alertas en esta zona. Acercá el mapa o aplicá filtros para verlas.</p>}
    <GeoMap points={points} onSelect={setSelectedId} onBoundsChange={setBounds} />
    {points.length > 0 && <div className="mt-4 flex flex-wrap gap-2" aria-label="Alertas del mapa">{points.map((point) => <button key={point.id} type="button" data-testid={`map-incident-${point.id}`} onClick={() => setSelectedId(point.id)} className={`road-chip rounded-full border px-3 py-1.5 text-xs font-bold ${selectedId === point.id ? "border-amber-500 bg-amber-100 text-amber-950" : "border-slate-300 bg-white text-slate-700"}`}>AR-{point.number} · {point.title}</button>)}</div>}
    {selectedId && <div className="mt-6"><IncidentDetails key={selectedId} actor={actor} id={selectedId} /></div>}
  </>
}
