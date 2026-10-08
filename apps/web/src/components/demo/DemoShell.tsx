"use client"

import { useMemo, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import type { Actor } from "@alerta/api"
import type { OperationalProfile } from "@alerta/shared"
import { CrmView } from "@/components/CrmView"
import { AdminView } from "@/components/AdminView"

export type View = "dashboard" | "alerts" | "map" | "clients" | "tasks" | "admin"
type Role = "citizen" | "police" | "firefighter" | "ranger" | "roads" | "admin"
type AlertStatus = "Pendiente" | "En revisión" | "En atención" | "Resuelta"
type Severity = "Crítica" | "Alta" | "Media" | "Resuelta"
type IncidentType = "Accidente" | "Animal en calzada" | "Obstáculo" | "Incendio" | "Fauna protegida" | "Infraestructura"
type IconName = "dashboard" | "alert" | "map" | "clients" | "tasks" | "admin" | "shield" | "search" | "bell" | "chevron" | "trend" | "clock" | "check" | "route" | "pin" | "car" | "animal" | "obstacle" | "fire" | "leaf" | "arrow" | "close" | "menu" | "user" | "camera"

type Alert = {
  id: string
  title: string
  type: IncidentType
  location: string
  jurisdiction: string
  time: string
  severity: Severity
  status: AlertStatus
  assignedTo: string
  x: number
  y: number
  description: string
}

type Task = {
  id: string
  title: string
  location: string
  schedule: string
  priority: "Urgente" | "Prioritaria" | "Programada"
  completed: boolean
  role: Exclude<Role, "citizen" | "admin">
}

const initialAlerts: Alert[] = [
  {
    id: "SV-2841",
    title: "Colisión múltiple",
    type: "Accidente",
    location: "RN 9 · Km 734",
    jurisdiction: "Destacamento Norte",
    time: "Hace 8 min",
    severity: "Crítica",
    status: "En atención",
    assignedTo: "Móvil 12",
    x: 66,
    y: 25,
    description:
      "Tres vehículos involucrados. Calzada parcialmente obstruida y personal médico en camino.",
  },
  {
    id: "SV-2839",
    title: "Animal suelto en calzada",
    type: "Animal en calzada",
    location: "RP 4 · Km 18",
    jurisdiction: "Destacamento Norte",
    time: "Hace 23 min",
    severity: "Alta",
    status: "Pendiente",
    assignedTo: "Sin asignar",
    x: 37,
    y: 42,
    description:
      "Se reporta ganado sobre la banquina con ingreso intermitente a la calzada.",
  },
  {
    id: "SV-2836",
    title: "Carga derramada",
    type: "Obstáculo",
    location: "AU Córdoba · Acceso 3",
    jurisdiction: "Distrito Centro",
    time: "Hace 41 min",
    severity: "Alta",
    status: "En revisión",
    assignedTo: "Móvil 08",
    x: 55,
    y: 58,
    description:
      "Materiales de construcción ocupan el carril lento. Tránsito con reducción de velocidad.",
  },
  {
    id: "SV-2831",
    title: "Vehículo detenido",
    type: "Obstáculo",
    location: "RN 20 · Km 12",
    jurisdiction: "Destacamento Norte",
    time: "Hace 1 h",
    severity: "Media",
    status: "En atención",
    assignedTo: "Móvil 05",
    x: 74,
    y: 72,
    description:
      "Vehículo siniestrado fuera del carril principal. Se requiere asistencia para retiro.",
  },
  {
    id: "SV-2828",
    title: "Siniestro sin lesionados",
    type: "Accidente",
    location: "RP 2 · Rotonda Este",
    jurisdiction: "Distrito Este",
    time: "Hace 2 h",
    severity: "Resuelta",
    status: "Resuelta",
    assignedTo: "Móvil 03",
    x: 24,
    y: 69,
    description:
      "Incidente atendido. Vehículos retirados y circulación normalizada.",
  },
  {
    id: "AM-2825",
    title: "Incendio de banquina",
    type: "Incendio",
    location: "RN 12 · Km 1518",
    jurisdiction: "Cuartel Central",
    time: "Hace 12 min",
    severity: "Crítica",
    status: "En atención",
    assignedTo: "Autobomba 04",
    x: 48,
    y: 31,
    description:
      "Foco activo con avance hacia vegetación cercana. Dotación de bomberos desplegada.",
  },
  {
    id: "AM-2822",
    title: "Fauna protegida herida",
    type: "Fauna protegida",
    location: "Acceso Parque Urugua-í",
    jurisdiction: "Reserva Urugua-í",
    time: "Hace 35 min",
    severity: "Alta",
    status: "En revisión",
    assignedTo: "Patrulla Ambiental 02",
    x: 18,
    y: 38,
    description:
      "Avistamiento de ejemplar herido próximo a la zona de amortiguamiento.",
  },
  {
    id: "VI-2819",
    title: "Socavación en banquina",
    type: "Infraestructura",
    location: "RP 17 · Km 44",
    jurisdiction: "Distrito Vial Norte",
    time: "Hace 52 min",
    severity: "Media",
    status: "Pendiente",
    assignedTo: "Sin asignar",
    x: 82,
    y: 51,
    description:
      "Erosión lateral con riesgo de afectar el carril lento. Requiere inspección técnica.",
  },
]

const initialTasks: Task[] = [
  {
    id: "TR-104",
    title: "Corte preventivo por operativo",
    location: "RN 9 · Acceso Norte",
    schedule: "Hoy · 14:30",
    priority: "Urgente",
    completed: false,
    role: "police",
  },
  {
    id: "TR-101",
    title: "Relevar señalización dañada",
    location: "RP 4 · Km 21–26",
    schedule: "Hoy · 16:00",
    priority: "Prioritaria",
    completed: false,
    role: "roads",
  },
  {
    id: "TR-098",
    title: "Control de velocidad preventivo",
    location: "RN 20 · Km 8",
    schedule: "Mañana · 07:00",
    priority: "Programada",
    completed: false,
    role: "police",
  },
  {
    id: "TR-094",
    title: "Asistencia en desvío temporal",
    location: "AU Córdoba · Acceso 2",
    schedule: "Hoy · 09:00",
    priority: "Prioritaria",
    completed: true,
    role: "police",
  },
  {
    id: "TR-091",
    title: "Controlar foco de incendio en banquina",
    location: "RN 12 · Km 1518",
    schedule: "Hoy · 13:45",
    priority: "Urgente",
    completed: false,
    role: "firefighter",
  },
  {
    id: "TR-087",
    title: "Rescate y traslado de fauna protegida",
    location: "Acceso Parque Urugua-í",
    schedule: "Hoy · 15:10",
    priority: "Prioritaria",
    completed: false,
    role: "ranger",
  },
]

const navItems: { id: View; label: string; icon: IconName }[] = [
  { id: "clients", label: "CRM", icon: "clients" },
  { id: "dashboard", label: "Inicio", icon: "dashboard" },
  { id: "alerts", label: "Alertas", icon: "alert" },
  { id: "map", label: "Mapa", icon: "map" },
  { id: "tasks", label: "Tareas", icon: "tasks" },
  { id: "admin", label: "Administración", icon: "admin" },
]

const routeByView: Record<View, string> = {
  dashboard: "/inicio",
  alerts: "/alertas",
  map: "/mapa",
  clients: "/crm",
  tasks: "/tareas",
  admin: "/admin",
}

const roleByProfile: Record<OperationalProfile, Role> = {
  POLICE: "police",
  FIREFIGHTER: "firefighter",
  RANGER: "ranger",
  ROADS: "roads",
}

const viewNames: Record<View, string> = {
  dashboard: "Panel operativo",
  alerts: "Gestión de alertas",
  map: "Mapa de incidencias",
  clients: "Directorio de clientes",
  tasks: "Tareas asignadas",
  admin: "Administración",
}

const roleProfiles: Record<Role, {
  label: string
  title: string
  person: string
  unit: string
  focus: string
}> = {
  citizen: {
    label: "Usuario común",
    title: "Ciudadano · Reporte y seguimiento",
    person: "María Benítez",
    unit: "Conductor registrado",
    focus: "Reportes propios",
  },
  police: {
    label: "Policía",
    title: "Policía · Seguridad Vial y Emergencias",
    person: "Of. Martina López",
    unit: "Destacamento Norte",
    focus: "Tránsito y siniestros",
  },
  firefighter: {
    label: "Bomberos",
    title: "Bomberos · Rescate y Emergencias",
    person: "Subof. Diego Acosta",
    unit: "Cuartel Central",
    focus: "Incendios y rescates",
  },
  ranger: {
    label: "Guardaparques",
    title: "Guardaparques · Protección Ambiental",
    person: "Ag. Lucía Ferreyra",
    unit: "Reserva Urugua-í",
    focus: "Fauna y áreas naturales",
  },
  roads: {
    label: "Vialidad",
    title: "Vialidad · Infraestructura en Ruta",
    person: "Op. Ramón Silva",
    unit: "Distrito Vial Norte",
    focus: "Calzada e infraestructura",
  },
  admin: {
    label: "Administrador",
    title: "Administrador · Control Global",
    person: "Lic. Paula Núñez",
    unit: "Administración central",
    focus: "Gestión integral",
  },
}

const iconPaths: Record<IconName, ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2.8 19a1.3 1.3 0 0 0 1.1 2h16.2a1.3 1.3 0 0 0 1.1-2L12 3Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </>
  ),
  map: (
    <>
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z" />
      <path d="M9 3v15M15 6v15" />
    </>
  ),
  tasks: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="m8 9 1.5 1.5L12 8M8 15h8" />
    </>
  ),
  clients: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20a6 6 0 0 1 12 0M16 4a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5" />
    </>
  ),
  admin: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
    </>
  ),
  shield: (
    <>
      <path d="M12 2 4 5v6c0 5.2 3.4 9.2 8 11 4.6-1.8 8-5.8 8-11V5l-8-3Z" />
      <path d="m8.5 12 2.2 2.2 4.8-5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  bell: (
    <>
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
      <path d="M10 21h4" />
    </>
  ),
  chevron: <path d="m9 18 6-6-6-6" />,
  trend: (
    <>
      <path d="m3 17 6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  route: (
    <>
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="5" r="2" />
      <path d="M6 17c0-5 12-3 12-10" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  car: (
    <>
      <path d="m5 17-1-5 2-5h12l2 5-1 5H5Z" />
      <path d="M7 17v2M17 17v2M4 12h16M8 14h.01M16 14h.01" />
    </>
  ),
  animal: (
    <>
      <path d="M6 9 3 5v7l3 3h12l3-3V5l-3 4" />
      <path d="M8 15v5M16 15v5M9 9h.01M15 9h.01" />
    </>
  ),
  obstacle: (
    <>
      <path d="M4 19 9 5h6l5 14H4Z" />
      <path d="M7 14h10M8 10h8" />
    </>
  ),
  fire: (
    <path d="M12 22c4 0 7-2.5 7-6.5 0-3-1.8-5.4-4.5-7.8.2 2-1 3.1-2 3.7.3-4-2.4-7.3-5-9.4.2 3.4-2.5 5.7-2.5 9.5C5 17.8 8 22 12 22Z" />
  ),
  leaf: (
    <>
      <path d="M20 4C12 4 5 7 5 14c0 3 2 5 5 5 7 0 10-7 10-15Z" />
      <path d="M4 21c2-6 6-9 12-12" />
    </>
  ),
  camera: (
    <>
      <path d="M4 7h3l2-3h6l2 3h3v13H4V7Z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
}

function Icon({
  name,
  size = 20,
  className = "",
}: {
  name: IconName
  size?: number
  className?: string
}) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      {iconPaths[name]}
    </svg>
  )
}

function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
  disabled = false,
}: {
  children: ReactNode
  onClick?: () => void
  variant?: "primary" | "secondary" | "ghost"
  className?: string
  disabled?: boolean
}) {
  const variants = {
    primary: "bg-pine text-white hover:bg-pine-soft shadow-sm",
    secondary:
      "bg-white text-ink border border-line hover:border-sage hover:bg-mist",
    ghost: "text-pine-soft hover:bg-mist",
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  )
}

function Badge({
  children,
  tone = "soft",
}: {
  children: ReactNode
  tone?:
    | "dark"
    | "strong"
    | "medium"
    | "soft"
    | "outline"
    | "danger"
    | "warning"
    | "caution"
    | "info"
    | "success"
    | "neutral"
}) {
  const tones = {
    dark: "bg-pine text-white",
    strong: "bg-fern text-white",
    medium: "bg-sage text-pine",
    soft: "bg-mint text-pine",
    outline: "bg-white border border-line text-pine-soft",
    danger: "bg-danger text-white",
    warning: "bg-warning text-white",
    caution: "bg-caution-bg text-caution border border-caution/30",
    info: "bg-info-bg text-info border border-info/25",
    success: "bg-success-bg text-success border border-success/25",
    neutral: "bg-neutral-bg text-neutral border border-neutral/20",
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

function SeverityBadge({ severity }: { severity: Severity }) {
  const tone: Record<Severity, "danger" | "warning" | "caution" | "success"> =
    {
      Crítica: "danger",
      Alta: "warning",
      Media: "caution",
      Resuelta: "success",
    }
  return <Badge tone={tone[severity]}>{severity}</Badge>
}

function StatusBadge({ status }: { status: AlertStatus }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted">
      <span
        className={`h-2 w-2 rounded-full ${
          status === "Resuelta"
            ? "bg-success"
            : status === "En atención"
              ? "bg-info"
              : status === "En revisión"
                ? "bg-caution"
                : "bg-neutral"
        }`}
      />
      {status}
    </span>
  )
}

function isAlertRelevant(alert: Alert, role: Role) {
  if (role === "admin" || role === "citizen") return true
  const typesByRole: Record<Exclude<Role, "admin" | "citizen">, IncidentType[]> =
    {
      police: ["Accidente", "Animal en calzada", "Obstáculo"],
      firefighter: ["Accidente", "Incendio"],
      ranger: ["Animal en calzada", "Incendio", "Fauna protegida"],
      roads: ["Obstáculo", "Infraestructura"],
    }
  return typesByRole[role].includes(alert.type)
}

function DemoShell({ actor, view }: { actor: Actor; view: View }) {
  const router = useRouter()
  const role: Role = actor.role === "SUPER_ADMIN" ? "admin" : roleByProfile[actor.profile]
  const [alerts, setAlerts] = useState(initialAlerts)
  const [tasks, setTasks] = useState(initialTasks)
  const [selectedAlertId, setSelectedAlertId] = useState(initialAlerts[0].id)
  const [statusFilter, setStatusFilter] = useState<AlertStatus | "Todas">(
    "Todas",
  )
  const [severityFilter, setSeverityFilter] = useState<Severity | "Todas">(
    "Todas",
  )
  const [search, setSearch] = useState("")
  const [mobileMenu, setMobileMenu] = useState(false)

  const roleAlerts = alerts.filter((alert) => isAlertRelevant(alert, role))
  const selectedAlert =
    roleAlerts.find((alert) => alert.id === selectedAlertId) ?? roleAlerts[0]
  const roleTasks =
    role === "admin"
      ? tasks
      : tasks.filter((task) => role !== "citizen" && task.role === role)
  const pendingTasks = roleTasks.filter((task) => !task.completed).length
  const unresolvedAlerts = roleAlerts.filter(
    (alert) => alert.status !== "Resuelta",
  ).length

  const navigate = (nextView: View) => {
    router.push(routeByView[nextView])
    setMobileMenu(false)
  }

  const updateAlertStatus = (id: string, status: AlertStatus) => {
    setAlerts((current) =>
      current.map((alert) =>
        alert.id === id
          ? {
              ...alert,
              status,
              severity: status === "Resuelta" ? "Resuelta" : alert.severity,
            }
          : alert,
      ),
    )
  }

  const assignAlert = (id: string) => {
    setAlerts((current) =>
      current.map((alert) =>
        alert.id === id
          ? {
              ...alert,
              assignedTo:
                alert.type === "Incendio"
                  ? "Autobomba 04"
                  : alert.type === "Fauna protegida"
                    ? "Patrulla Ambiental 02"
                    : alert.type === "Infraestructura"
                      ? "Cuadrilla Vial 06"
                      : alert.assignedTo === "Móvil 12"
                        ? "Móvil 08"
                        : "Móvil 12",
              status:
                alert.status === "Pendiente" ? "En revisión" : alert.status,
            }
          : alert,
      ),
    )
  }

  const toggleTask = (id: string) => {
    setTasks((current) =>
      current.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    )
  }

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      <Sidebar
        actor={actor}
        activeView={view}
        isOpen={mobileMenu}
        navigate={navigate}
        onClose={() => setMobileMenu(false)}
        pendingAlerts={unresolvedAlerts}
        pendingTasks={pendingTasks}
        role={role}
      />

      <div className="min-h-screen lg:pl-64">
        <Header
          actor={actor}
          onMenu={() => setMobileMenu(true)}
          role={role}
          search={search}
          setSearch={setSearch}
          view={view}
        />
        <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {view !== "clients" && view !== "admin" && (
            <p className="mb-6 rounded-xl border border-caution bg-caution-bg px-4 py-3 text-sm font-semibold text-ink-muted">
              Vista demostrativa: los incidentes, el mapa y las tareas aún usan datos ilustrativos.
            </p>
          )}
          {view === "dashboard" && (
            <>
              {role === "citizen" ? (
                <CitizenDashboard
                  addAlert={(alert) =>
                    setAlerts((current) => [alert, ...current])
                  }
                  navigate={navigate}
                />
              ) : (
                <Dashboard
                  alerts={roleAlerts}
                  actorName={actor.name}
                  navigate={navigate}
                  pendingTasks={pendingTasks}
                  role={role}
                  selectAlert={(id) => {
                    setSelectedAlertId(id)
                    navigate("alerts")
                  }}
                />
              )}
            </>
          )}
          {view === "alerts" && (
            <AlertsView
              alerts={roleAlerts}
              assignAlert={assignAlert}
              search={search}
              severityFilter={severityFilter}
              setSeverityFilter={setSeverityFilter}
              setStatusFilter={setStatusFilter}
              statusFilter={statusFilter}
              updateStatus={updateAlertStatus}
            />
          )}
          {view === "map" && (
            <MapView
              alerts={roleAlerts}
              selectedAlert={selectedAlert}
              selectAlert={setSelectedAlertId}
              updateStatus={updateAlertStatus}
            />
          )}
          {view === "tasks" && (
            <TasksView tasks={roleTasks} toggleTask={toggleTask} />
          )}
          {view === "clients" && actor.role === "SUPER_ADMIN" && <CrmView />}
          {view === "admin" && actor.role === "SUPER_ADMIN" && <AdminView />}
        </main>
      </div>
    </div>
  )
}

function Sidebar({
  actor,
  activeView,
  isOpen,
  navigate,
  onClose,
  pendingAlerts,
  pendingTasks,
  role,
}: {
  actor: Actor
  activeView: View
  isOpen: boolean
  navigate: (view: View) => void
  onClose: () => void
  pendingAlerts: number
  pendingTasks: number
  role: Role
}) {
  return (
    <>
      {isOpen && (
        <button
          aria-label="Cerrar navegación"
          className="fixed inset-0 z-40 bg-pine/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          type="button"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-pine text-white transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-white/10 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-pine">
              <Icon name="shield" size={22} />
            </div>
            <div>
              <p className="text-sm font-bold tracking-wide">ALERTA EN RUTA</p>
              <p className="text-xs text-white/55">Misiones, Argentina</p>
            </div>
          </div>
          <button
            aria-label="Cerrar menú"
            className="rounded-lg p-2 text-white/70 hover:bg-white/10 lg:hidden"
            onClick={onClose}
            type="button"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-7" aria-label="Navegación principal">
          <p className="mb-3 px-3 text-xs font-bold uppercase tracking-widest text-white/35">
            Plataforma
          </p>
          <div className="space-y-1.5">
            {navItems.filter((item) => role === "admin" || (item.id !== "clients" && item.id !== "admin")).map((item) => {
              const count =
                item.id === "alerts"
                  ? pendingAlerts
                  : item.id === "tasks"
                    ? pendingTasks
                    : null
              return (
                <button
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                    activeView === item.id
                      ? "bg-white text-pine shadow-lg shadow-pine/20"
                      : "text-white/65 hover:bg-white/10 hover:text-white"
                  }`}
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  type="button"
                >
                  <Icon name={item.icon} size={19} />
                  <span className="flex-1">{item.label}</span>
                  {count !== null && count > 0 && (
                    <span
                      className={`flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs ${
                        activeView === item.id
                          ? "bg-mint text-pine"
                          : "bg-white/15 text-white"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </nav>

        <div className="m-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
              <Icon name="user" size={18} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {actor.name}
              </p>
              <p className="text-xs text-white/50">{actor.organizationName ?? "Plataforma"}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3 text-xs font-semibold text-white/60">
            <span className="h-2 w-2 rounded-full bg-sage" />
            {roleProfiles[role].focus}
          </div>
        </div>
      </aside>
    </>
  )
}

function Header({
  actor,
  onMenu,
  role,
  search,
  setSearch,
  view,
}: {
  actor: Actor
  onMenu: () => void
  role: Role
  search: string
  setSearch: (value: string) => void
  view: View
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="flex h-20 items-center gap-4 px-4 sm:px-6 lg:px-8">
        <button
          aria-label="Abrir navegación"
          className="rounded-xl border border-line p-2.5 text-pine lg:hidden"
          onClick={onMenu}
          type="button"
        >
          <Icon name="menu" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wider text-fern">
            {roleProfiles[role].title}
          </p>
          <h1 className="mt-1 truncate text-xl font-bold tracking-tight text-ink">
            {viewNames[view]}
          </h1>
        </div>
        <span className="hidden rounded-xl border border-line bg-canvas px-3 py-2 text-sm font-bold text-pine lg:block">{actor.organizationName ?? "Super administrador"}</span>
        {view === "alerts" && <label className="hidden w-full max-w-xs items-center gap-2 rounded-xl border border-line bg-canvas px-3 py-2.5 text-ink-muted focus-within:border-fern md:flex">
          <Icon name="search" size={18} />
          <input
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar alerta o ubicación"
            type="search"
            value={search}
          />
        </label>}
        <button
          aria-label="Cerrar sesión"
          className="rounded-xl border border-line px-3 py-2.5 text-sm font-bold text-pine hover:bg-mist"
          onClick={() => signOut({ callbackUrl: "/login" })}
          type="button"
        >
          Salir
        </button>
      </div>
    </header>
  )
}

function PageIntro({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-fern">
          {eyebrow}
        </p>
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">
          {description}
        </p>
      </div>
      {action}
    </div>
  )
}

function CitizenDashboard({
  addAlert,
  navigate,
}: {
  addAlert: (alert: Alert) => void
  navigate: (view: View) => void
}) {
  const [type, setType] = useState<IncidentType>("Accidente")
  const [location, setLocation] = useState("")
  const [description, setDescription] = useState("")
  const [photoName, setPhotoName] = useState("")
  const [trackingCode, setTrackingCode] = useState("")
  const [locating, setLocating] = useState(false)

  const useGps = () => {
    setLocating(true)
    window.setTimeout(() => {
      setLocation("RN 12 · Km 1504 · GPS -27.362, -55.901")
      setLocating(false)
    }, 600)
  }

  const submitReport = () => {
    if (!location.trim() || !description.trim()) return
    const code = `AR-${String(Date.now()).slice(-6)}`
    addAlert({
      id: code,
      title: type,
      type,
      location,
      jurisdiction: "Centro de recepción",
      time: "Ahora",
      severity: "Media",
      status: "Pendiente",
      assignedTo: "Sin asignar",
      x: 58,
      y: 46,
      description,
    })
    setTrackingCode(code)
  }

  if (trackingCode) {
    return (
      <section className="mx-auto max-w-3xl py-8">
        <div className="rounded-3xl border border-line bg-white p-7 text-center shadow-card sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-pine text-white">
            <Icon name="check" size={30} />
          </div>
          <p className="mt-6 text-xs font-bold uppercase tracking-widest text-fern">
            Reporte recibido
          </p>
          <h2 className="mt-2 text-3xl font-bold">Gracias por avisarnos</h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-ink-muted">
            El centro operativo ya recibió la incidencia. Guardá este código
            para consultar su evolución.
          </p>
          <div className="mx-auto mt-7 max-w-sm rounded-2xl bg-mist p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-faint">
              Código de seguimiento
            </p>
            <p className="mt-2 text-3xl font-bold tracking-wider text-pine">
              {trackingCode}
            </p>
          </div>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Button onClick={() => navigate("alerts")}>
              Ver seguimiento <Icon name="arrow" size={16} />
            </Button>
            <Button
              onClick={() => {
                setTrackingCode("")
                setLocation("")
                setDescription("")
                setPhotoName("")
              }}
              variant="secondary"
            >
              Crear otro reporte
            </Button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <>
      <PageIntro
        description="Informá una situación en ruta en pocos pasos. Tu reporte será derivado al organismo correspondiente."
        eyebrow="Reporte ciudadano"
        title="¿Qué está pasando?"
        action={
          <Button onClick={() => navigate("alerts")} variant="secondary">
            <Icon name="search" size={16} /> Consultar seguimiento
          </Button>
        }
      />
      <section className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-7">
          <div className="mb-7">
            <p className="text-sm font-bold">1. Tipo de incidente</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {([
                "Accidente",
                "Animal en calzada",
                "Obstáculo",
                "Incendio",
                "Fauna protegida",
                "Infraestructura",
              ] as IncidentType[]).map((incidentType) => (
                <button
                  className={`flex items-center gap-3 rounded-xl border p-3 text-left text-sm font-semibold transition ${
                    type === incidentType
                      ? "border-pine bg-pine text-white"
                      : "border-line bg-white text-ink hover:bg-mist"
                  }`}
                  key={incidentType}
                  onClick={() => setType(incidentType)}
                  type="button"
                >
                  <Icon name={incidentIcon(incidentType)} size={19} />
                  {incidentType}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-bold">2. Ubicación</span>
              <input
                className="mt-3 w-full rounded-xl border border-line bg-canvas px-4 py-3 text-sm outline-none focus:border-fern"
                onChange={(event) => setLocation(event.target.value)}
                placeholder="Ruta, kilómetro o referencia"
                value={location}
              />
            </label>
            <div>
              <p className="text-sm font-bold">Geolocalización</p>
              <Button
                className="mt-3 w-full"
                onClick={useGps}
                variant="secondary"
              >
                <Icon name="pin" size={17} />
                {locating ? "Obteniendo ubicación..." : "Usar mi ubicación GPS"}
              </Button>
            </div>
          </div>

          <label className="mt-6 block">
            <span className="text-sm font-bold">3. Descripción</span>
            <textarea
              className="mt-3 min-h-32 w-full resize-none rounded-xl border border-line bg-canvas px-4 py-3 text-sm leading-6 outline-none focus:border-fern"
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describí lo que ves y si hay personas afectadas..."
              value={description}
            />
          </label>

          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-dashed border-sage bg-mist p-4 sm:flex-row sm:items-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-pine">
              <Icon name="camera" size={21} />
            </span>
            <div className="flex-1">
              <p className="text-sm font-bold">Foto opcional</p>
              <p className="mt-1 text-xs text-ink-faint">
                Una imagen ayuda a evaluar la situación.
              </p>
            </div>
            <label className="cursor-pointer rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-bold text-pine">
              {photoName || "Seleccionar foto"}
              <input
                accept="image/*"
                className="sr-only"
                onChange={(event) =>
                  setPhotoName(event.target.files?.[0]?.name ?? "")
                }
                type="file"
              />
            </label>
          </div>

          <Button
            className="mt-7 w-full sm:w-auto"
            disabled={!location.trim() || !description.trim()}
            onClick={submitReport}
          >
            Enviar reporte <Icon name="arrow" size={17} />
          </Button>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl bg-pine p-5 text-white">
            <Icon name="shield" size={26} />
            <h3 className="mt-5 font-bold">Tu seguridad primero</h3>
            <p className="mt-2 text-sm leading-6 text-white/65">
              Detenete en un lugar seguro antes de completar el reporte. No te
              acerques a incendios, animales o vehículos inestables.
            </p>
          </div>
          <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
            <p className="text-xs font-bold uppercase tracking-wider text-fern">
              Proceso
            </p>
            {[
              "Enviás el reporte",
              "Validamos la alerta",
              "Derivamos ayuda",
            ].map((step, index) => (
              <div className="mt-4 flex items-center gap-3" key={step}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-mint text-xs font-bold text-pine">
                  {index + 1}
                </span>
                <span className="text-sm font-semibold">{step}</span>
              </div>
            ))}
          </div>
        </aside>
      </section>
    </>
  )
}

function Dashboard({
  alerts,
  actorName,
  navigate,
  pendingTasks,
  role,
  selectAlert,
}: {
  alerts: Alert[]
  actorName: string
  navigate: (view: View) => void
  pendingTasks: number
  role: Exclude<Role, "citizen">
  selectAlert: (id: string) => void
}) {
  const activeAlerts = alerts.filter((alert) => alert.status !== "Resuelta")
  const metrics = [
    {
      label: "Alertas activas",
      value: activeAlerts.length,
      detail: "en jurisdicción",
      icon: "alert" as IconName,
    },
    {
      label: "En atención",
      value: alerts.filter((alert) => alert.status === "En atención").length,
      detail: "unidades operativas",
      icon: "route" as IconName,
    },
    {
      label: "Tareas pendientes",
      value: pendingTasks,
      detail: "para esta guardia",
      icon: "tasks" as IconName,
    },
    {
      label: "Tiempo de respuesta",
      value: "11 min",
      detail: "promedio de hoy",
      icon: "clock" as IconName,
    },
  ]

  return (
    <>
      <PageIntro
        description={`Vista de ${roleProfiles[role].focus.toLowerCase()} y coordinación de recursos en Misiones.`}
        eyebrow="Turno mañana · 06:00–18:00"
        title={`Buen día, ${actorName}`}
        action={
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-semibold text-pine">
            <span className="h-2.5 w-2.5 rounded-full bg-fern" />
            Panel de demostración
          </div>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => (
          <article
            className="rounded-2xl border border-line bg-white p-5 shadow-card"
            key={metric.label}
          >
            <div className="mb-6 flex items-start justify-between">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                  index === 0 ? "bg-pine text-white" : "bg-mint text-pine"
                }`}
              >
                <Icon name={metric.icon} size={21} />
              </div>
              {index === 0 && <Badge tone="soft">+2 hoy</Badge>}
            </div>
            <p className="text-3xl font-bold tracking-tight">{metric.value}</p>
            <p className="mt-1 text-sm font-semibold">{metric.label}</p>
            <p className="mt-1 text-xs text-ink-faint">{metric.detail}</p>
          </article>
        ))}
      </section>

      <section className="mt-7 grid gap-7 xl:grid-cols-[1fr_22rem]">
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
            <div>
              <h3 className="font-bold">Alertas recientes</h3>
              <p className="mt-1 text-xs text-ink-faint">
                Priorizadas para {roleProfiles[role].label}
              </p>
            </div>
            <Button onClick={() => navigate("alerts")} variant="ghost">
              Ver todas <Icon name="arrow" size={16} />
            </Button>
          </div>
          <div className="divide-y divide-line">
            {alerts.slice(0, 4).map((alert) => (
              <button
                className="grid w-full gap-3 px-5 py-4 text-left transition hover:bg-mist sm:grid-cols-[auto_1fr_auto] sm:items-center sm:px-6"
                key={alert.id}
                onClick={() => selectAlert(alert.id)}
                type="button"
              >
                <AlertIcon type={alert.type} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{alert.title}</p>
                    <SeverityBadge severity={alert.severity} />
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">
                    {alert.location} · {alert.time}
                  </p>
                </div>
                <StatusBadge status={alert.status} />
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="mb-3 font-bold">Accesos rápidos</h3>
          <div className="space-y-3">
            <QuickAction
              description="Visualizar eventos georreferenciados"
              icon="map"
              label="Abrir mapa operativo"
              onClick={() => navigate("map")}
            />
            <QuickAction
              description="Revisar asignaciones de la guardia"
              icon="tasks"
              label="Gestionar tareas"
              onClick={() => navigate("tasks")}
            />
            <QuickAction
              description="Atender reportes sin asignación"
              icon="alert"
              label="Alertas pendientes"
              onClick={() => navigate("alerts")}
            />
          </div>
        </div>
      </section>
    </>
  )
}

function QuickAction({
  description,
  icon,
  label,
  onClick,
}: {
  description: string
  icon: IconName
  label: string
  onClick: () => void
}) {
  return (
    <button
      className="group flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-sage"
      onClick={onClick}
      type="button"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-pine">
        <Icon name={icon} size={20} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{label}</span>
        <span className="mt-0.5 block text-xs text-ink-faint">
          {description}
        </span>
      </span>
      <Icon
        className="text-sage transition group-hover:translate-x-1 group-hover:text-pine"
        name="chevron"
        size={18}
      />
    </button>
  )
}

function incidentIcon(type: Alert["type"]): IconName {
  const icons: Record<Alert["type"], IconName> = {
    Accidente: "car",
    "Animal en calzada": "animal",
    Obstáculo: "obstacle",
    Incendio: "fire",
    "Fauna protegida": "leaf",
    Infraestructura: "route",
  }
  return icons[type]
}

function AlertIcon({ type }: { type: Alert["type"] }) {
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-pine">
      <Icon name={incidentIcon(type)} size={19} />
    </span>
  )
}

function AlertsView({
  alerts,
  assignAlert,
  search,
  severityFilter,
  setSeverityFilter,
  setStatusFilter,
  statusFilter,
  updateStatus,
}: {
  alerts: Alert[]
  assignAlert: (id: string) => void
  search: string
  severityFilter: Severity | "Todas"
  setSeverityFilter: (value: Severity | "Todas") => void
  setStatusFilter: (value: AlertStatus | "Todas") => void
  statusFilter: AlertStatus | "Todas"
  updateStatus: (id: string, status: AlertStatus) => void
}) {
  const filteredAlerts = useMemo(
    () =>
      alerts.filter((alert) => {
        const matchesStatus =
          statusFilter === "Todas" || alert.status === statusFilter
        const matchesSeverity =
          severityFilter === "Todas" || alert.severity === severityFilter
        const query = search.toLowerCase()
        const matchesSearch =
          !query ||
          `${alert.title} ${alert.location} ${alert.id}`
            .toLowerCase()
            .includes(query)
        return matchesStatus && matchesSeverity && matchesSearch
      }),
    [alerts, severityFilter, search, statusFilter],
  )

  return (
    <>
      <PageIntro
        description="Clasificá, asigná y actualizá los incidentes reportados dentro de tu jurisdicción."
        eyebrow="Centro de despacho"
        title="Alertas viales"
        action={
          <div className="rounded-xl bg-mint px-4 py-2.5 text-sm font-bold text-pine">
            {filteredAlerts.length} resultados
          </div>
        }
      />

      <section className="mb-5 rounded-2xl border border-line bg-white p-4 shadow-card">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap gap-2">
            {([
              "Todas",
              "Pendiente",
              "En revisión",
              "En atención",
              "Resuelta",
            ] as const).map((status) => (
              <button
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  statusFilter === status
                    ? "bg-pine text-white"
                    : "bg-canvas text-ink-muted hover:bg-mint hover:text-pine"
                }`}
                key={status}
                onClick={() => setStatusFilter(status)}
                type="button"
              >
                {status}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm font-semibold text-ink-muted">
            Gravedad
            <select
              className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold text-ink outline-none focus:border-fern"
              onChange={(event) =>
                setSeverityFilter(event.target.value as Severity | "Todas")
              }
              value={severityFilter}
            >
              <option>Todas</option>
              <option>Crítica</option>
              <option>Alta</option>
              <option>Media</option>
              <option>Resuelta</option>
            </select>
          </label>
        </div>
      </section>

      <section className="space-y-3">
        {filteredAlerts.map((alert) => (
          <article
            className="rounded-2xl border border-line bg-white p-5 shadow-card"
            key={alert.id}
          >
            <div className="flex flex-col gap-5 xl:flex-row xl:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-4">
                <AlertIcon type={alert.type} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-ink-faint">
                      {alert.id}
                    </span>
                    <SeverityBadge severity={alert.severity} />
                    <StatusBadge status={alert.status} />
                  </div>
                  <h3 className="mt-2 text-lg font-bold">{alert.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    {alert.location} · {alert.jurisdiction} · {alert.time}
                  </p>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-faint">
                    {alert.description}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0">
                <div className="mr-2">
                  <p className="text-xs text-ink-faint">Unidad asignada</p>
                  <p className="mt-1 text-sm font-bold">{alert.assignedTo}</p>
                </div>
                <Button
                  disabled={alert.status === "Resuelta"}
                  onClick={() => assignAlert(alert.id)}
                  variant="secondary"
                >
                  <Icon name="route" size={16} />
                  Derivar
                </Button>
                <select
                  aria-label={`Cambiar estado de ${alert.title}`}
                  className="rounded-xl border border-line bg-pine px-3 py-2.5 text-sm font-semibold text-white outline-none disabled:opacity-50"
                  disabled={alert.status === "Resuelta"}
                  onChange={(event) =>
                    updateStatus(alert.id, event.target.value as AlertStatus)
                  }
                  value={alert.status}
                >
                  <option>Pendiente</option>
                  <option>En revisión</option>
                  <option>En atención</option>
                  <option>Resuelta</option>
                </select>
              </div>
            </div>
          </article>
        ))}
        {filteredAlerts.length === 0 && (
          <div className="rounded-2xl border border-dashed border-sage bg-white py-14 text-center">
            <p className="font-bold">No hay alertas con estos filtros</p>
            <p className="mt-1 text-sm text-ink-faint">
              Ajustá el estado, la gravedad o la búsqueda.
            </p>
          </div>
        )}
      </section>
    </>
  )
}

function MapView({
  alerts,
  selectedAlert,
  selectAlert,
  updateStatus,
}: {
  alerts: Alert[]
  selectedAlert: Alert
  selectAlert: (id: string) => void
  updateStatus: (id: string, status: AlertStatus) => void
}) {
  return (
    <>
      <PageIntro
        description="Ubicación aproximada de accidentes, animales en calzada y obstáculos reportados."
        eyebrow="Cobertura territorial"
        title="Mapa operativo"
        action={
          <div className="flex flex-wrap gap-2">
            <Badge tone="outline">Accidentes</Badge>
            <Badge tone="outline">Animales</Badge>
            <Badge tone="outline">Obstáculos</Badge>
            <Badge tone="outline">Ambientales</Badge>
          </div>
        }
      />

      <section className="grid overflow-hidden rounded-2xl border border-line bg-white shadow-card xl:grid-cols-[1fr_23rem]">
        <div className="relative min-h-[34rem] overflow-hidden bg-map">
          <div className="absolute inset-0 opacity-60 map-grid" />
          <div className="absolute -left-14 top-1/3 h-20 w-[120%] -rotate-6 border-y-8 border-white bg-sage/50" />
          <div className="absolute -top-16 left-1/2 h-[130%] w-16 rotate-12 border-x-8 border-white bg-mint" />
          <div className="absolute left-3 top-3 z-10 rounded-xl border border-line bg-white/95 p-3 shadow-card">
            <p className="text-xs font-bold text-pine">Destacamento Norte</p>
            <p className="mt-1 text-xs text-ink-faint">
              {alerts.filter((a) => a.status !== "Resuelta").length} eventos
              activos
            </p>
          </div>

          {alerts.map((alert) => (
            <button
              aria-label={`${alert.title}, ${alert.location}`}
              className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white p-2.5 shadow-lg transition hover:scale-110 ${
                selectedAlert.id === alert.id
                  ? "bg-pine text-white ring-4 ring-info/40"
                  : alert.severity === "Crítica"
                    ? "bg-danger text-white"
                    : alert.severity === "Alta"
                      ? "bg-warning text-white"
                      : alert.severity === "Media"
                        ? "bg-caution text-white"
                        : "bg-success text-white"
              }`}
              key={alert.id}
              onClick={() => selectAlert(alert.id)}
              style={{ left: `${alert.x}%`, top: `${alert.y}%` }}
              type="button"
            >
              <Icon name={incidentIcon(alert.type)} size={18} />
            </button>
          ))}
        </div>

        <aside className="border-t border-line p-6 xl:border-l xl:border-t-0">
          <div className="flex items-start justify-between gap-3">
            <AlertIcon type={selectedAlert.type} />
            <SeverityBadge severity={selectedAlert.severity} />
          </div>
          <p className="mt-5 text-xs font-bold text-ink-faint">
            {selectedAlert.id}
          </p>
          <h3 className="mt-1 text-xl font-bold">{selectedAlert.title}</h3>
          <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-pine">
            <Icon name="pin" size={16} />
            {selectedAlert.location}
          </p>
          <p className="mt-4 text-sm leading-6 text-ink-muted">
            {selectedAlert.description}
          </p>
          <dl className="mt-6 space-y-4 border-y border-line py-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-faint">Estado</dt>
              <dd>
                <StatusBadge status={selectedAlert.status} />
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-faint">Reportado</dt>
              <dd className="font-semibold">{selectedAlert.time}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-faint">Unidad</dt>
              <dd className="font-semibold">{selectedAlert.assignedTo}</dd>
            </div>
          </dl>
          <Button
            className="mt-5 w-full"
            disabled={selectedAlert.status === "Resuelta"}
            onClick={() =>
              updateStatus(
                selectedAlert.id,
                selectedAlert.status === "Pendiente"
                  ? "En revisión"
                  : "En atención",
              )
            }
          >
            <Icon name="route" size={17} />
            {selectedAlert.status === "Pendiente"
              ? "Tomar intervención"
              : "Confirmar atención"}
          </Button>
        </aside>
      </section>
    </>
  )
}

function TasksView({
  tasks,
  toggleTask,
}: {
  tasks: Task[]
  toggleTask: (id: string) => void
}) {
  const [showCompleted, setShowCompleted] = useState(true)
  const visibleTasks = showCompleted
    ? tasks
    : tasks.filter((task) => !task.completed)
  const completed = tasks.filter((task) => task.completed).length

  return (
    <>
      <PageIntro
        description="Operativos, relevamientos y cortes preventivos asignados al personal de la guardia."
        eyebrow="Plan de guardia"
        title="Tareas asignadas"
        action={
          <Button
            onClick={() => setShowCompleted((current) => !current)}
            variant="secondary"
          >
            <Icon name={showCompleted ? "close" : "check"} size={16} />
            {showCompleted ? "Ocultar completadas" : "Mostrar completadas"}
          </Button>
        }
      />

      <section className="mb-6 grid gap-4 sm:grid-cols-3">
        <TaskMetric
          label="Pendientes"
          value={tasks.length - completed}
          icon="clock"
        />
        <TaskMetric label="Completadas" value={completed} icon="check" />
        <TaskMetric
          label="Progreso de guardia"
          value={`${
            tasks.length ? Math.round((completed / tasks.length) * 100) : 0
          }%`}
          icon="trend"
        />
      </section>

      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
          <div>
            <h3 className="font-bold">Agenda operativa</h3>
            <p className="mt-1 text-xs text-ink-faint">
              Ordenada por prioridad y horario
            </p>
          </div>
          <Badge tone="soft">{tasks.length - completed} por hacer</Badge>
        </div>
        <div className="divide-y divide-line">
          {visibleTasks.map((task) => (
            <article
              className={`flex flex-col gap-4 p-5 transition sm:flex-row sm:items-center sm:px-6 ${
                task.completed ? "bg-canvas/70" : "hover:bg-mist"
              }`}
              key={task.id}
            >
              <button
                aria-label={
                  task.completed
                    ? `Reabrir ${task.title}`
                    : `Completar ${task.title}`
                }
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 transition ${
                  task.completed
                    ? "border-pine bg-pine text-white"
                    : "border-sage bg-white text-transparent hover:bg-mint hover:text-pine"
                }`}
                onClick={() => toggleTask(task.id)}
                type="button"
              >
                <Icon name="check" size={20} />
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className={`font-bold ${
                      task.completed ? "text-ink-faint line-through" : ""
                    }`}
                  >
                    {task.title}
                  </p>
                  <Badge
                    tone={
                      task.priority === "Urgente"
                        ? "danger"
                        : task.priority === "Prioritaria"
                          ? "warning"
                          : "info"
                    }
                  >
                    {task.priority}
                  </Badge>
                </div>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="pin" size={15} />
                    {task.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon name="clock" size={15} />
                    {task.schedule}
                  </span>
                </p>
              </div>
              <Button
                onClick={() => toggleTask(task.id)}
                variant={task.completed ? "ghost" : "secondary"}
              >
                {task.completed ? "Reabrir tarea" : "Marcar completada"}
              </Button>
            </article>
          ))}
          {visibleTasks.length === 0 && (
            <div className="py-14 text-center">
              <p className="font-bold">Guardia al día</p>
              <p className="mt-1 text-sm text-ink-faint">
                No quedan tareas pendientes.
              </p>
            </div>
          )}
        </div>
      </section>
    </>
  )
}

function TaskMetric({
  icon,
  label,
  value,
}: {
  icon: IconName
  label: string
  value: string | number
}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 shadow-card">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-mint text-pine">
        <Icon name={icon} size={20} />
      </span>
      <div>
        <p className="text-xl font-bold">{value}</p>
        <p className="text-sm text-ink-muted">{label}</p>
      </div>
    </div>
  )
}

export default DemoShell
