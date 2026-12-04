"use client"

import type { Actor } from "@alerta/api"
import Image from "next/image"
import { signOut } from "next-auth/react"
import { useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"

export type WorkspaceView = "dashboard" | "alerts" | "map" | "tasks" | "clients" | "admin" | "opportunities" | "report" | "my-reports" | "profile"

const paths: Record<WorkspaceView, string> = {
  dashboard: "/inicio",
  alerts: "/alertas",
  map: "/mapa",
  tasks: "/tareas",
  clients: "/crm",
  admin: "/admin",
  opportunities: "/oportunidades",
  report: "/reportar",
  "my-reports": "/mis-reportes",
  profile: "/mi-perfil",
}

const labels: Record<WorkspaceView, string> = {
  dashboard: "Inicio",
  alerts: "Alertas",
  map: "Mapa",
  tasks: "Tareas",
  clients: "CRM",
  admin: "Administración",
  opportunities: "Oportunidades",
  report: "Nuevo reporte",
  "my-reports": "Mis reportes",
  profile: "Mi perfil",
}

function actorNavigation(actor: Actor): WorkspaceView[] {
  if (actor.role === "CITIZEN") return ["report", "my-reports", "profile"]
  if (actor.role === "SUPER_ADMIN") return ["clients", "dashboard", "alerts", "map", "tasks", "admin", "opportunities"]
  return ["dashboard", "alerts", "map", "tasks"]
}

export function WorkspaceShell({ actor, view, children }: { actor: Actor; view: WorkspaceView; children: ReactNode }) {
  const router = useRouter()
  const [menuOpen, setMenuOpen] = useState<boolean>(false)

  function navigate(destination: WorkspaceView): void {
    router.push(paths[destination])
    setMenuOpen(false)
  }

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      {menuOpen && <button type="button" aria-label="Cerrar navegación" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-40 bg-pine/40 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#17272e] text-white transition-transform lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <Image src="/branding/alerta-en-rutas-512.png" alt="Alerta en Rutas" width={40} height={40} className="rounded-xl bg-white object-contain p-1" priority />
            <div><p className="text-sm font-bold tracking-wide">ALERTA EN RUTAS</p><p className="text-xs text-white/55">Misiones, Argentina</p></div>
          </div>
          <button type="button" aria-label="Cerrar menú" onClick={() => setMenuOpen(false)} className="rounded-lg p-2 text-white/70 lg:hidden">✕</button>
        </div>
        <nav className="flex-1 px-3 py-7" aria-label="Navegación principal">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-widest text-white/35">Plataforma</p>
          <div className="space-y-1.5">
            {actorNavigation(actor).map((destination) => (
              <button
                key={destination}
                type="button"
                onClick={() => navigate(destination)}
                className={`flex w-full items-center rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${view === destination ? "bg-amber-300 text-slate-950 shadow-lg shadow-amber-950/20" : "text-white/65 hover:bg-white/10 hover:text-white"}`}
              >
                {labels[destination]}
              </button>
            ))}
          </div>
        </nav>
        <div className="m-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <p className="truncate text-sm font-semibold">{actor.name}</p>
          <p className="mt-1 truncate text-xs text-white/55">{actor.organizationName ?? (actor.role === "CITIZEN" ? "Ciudadanía" : "Plataforma")}</p>
        </div>
      </aside>
      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
          <div className="flex h-20 items-center gap-4 px-4 sm:px-6 lg:px-8">
            <button type="button" aria-label="Abrir navegación" onClick={() => setMenuOpen(true)} className="rounded-xl border border-line px-3 py-2 text-pine lg:hidden">☰</button>
            <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wider text-fern">Alerta en Rutas</p><h1 className="truncate text-lg font-bold sm:text-xl">{labels[view]}</h1></div>
            <button type="button" onClick={() => signOut({ callbackUrl: "/login" })} aria-label="Cerrar sesión" className="rounded-xl border border-line px-3 py-2.5 text-sm font-bold text-pine hover:bg-mist">Salir</button>
          </div>
        </header>
        <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  )
}
