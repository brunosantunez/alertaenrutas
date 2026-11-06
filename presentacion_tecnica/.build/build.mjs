import fs from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { Presentation, PresentationFile } from "@oai/artifact-tool"

const workspaceDir = "/home/pulpo/Projects/alertaenrutas-main/presentacion_tecnica"
const SKILL_DIR = "/home/pulpo/.codex/plugins/cache/openai-primary-runtime/presentations/26.1104.12130/skills/presentations"
const FINAL_PPTX = path.join(workspaceDir, "output", "Alerta_en_Rutas_presentacion_tecnica_final.pptx")
const RUNTIME_PYTHON = "/home/pulpo/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3"
const W = 1280
const H = 720
const C = { pine: "#18343c", ink: "#17252a", muted: "#43545a", canvas: "#f4f2ed", white: "#ffffff", amber: "#985919", sand: "#eed4a8", line: "#a9b3b2", green: "#2e7d4f", red: "#c62828" }
const FONT = "Noto Sans"
const p = Presentation.create({ slideSize: { width: W, height: H } })

function box(slide, x, y, w, h, color) {
  return slide.shapes.add({ geometry: "rect", position: { left: x, top: y, width: w, height: h }, fill: color, line: { style: "solid", fill: "none", width: 0 } })
}
function text(slide, value, x, y, w, h, size, color, bold = false) {
  const shape = slide.shapes.add({ geometry: "textbox", position: { left: x, top: y, width: w, height: h }, fill: "none", line: { style: "solid", fill: "none", width: 0 } })
  shape.text = value
  shape.text.style = { typeface: FONT, fontSize: size, color, bold }
  return shape
}
function base(title, index, dark = false) {
  const slide = p.slides.add()
  slide.background.fill = dark ? C.pine : C.canvas
  text(slide, title, 76, 57, 1110, 76, 45, dark ? C.white : C.pine, true)
  box(slide, 78, 143, 100, 5, C.amber)
  text(slide, String(index).padStart(2, "0"), 1153, 661, 50, 30, 17, dark ? C.sand : C.muted)
  return slide
}
async function imageBytes(file) {
  const b = await fs.readFile(file)
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}
const road = await imageBytes(path.join(workspaceDir, "assets", "portada-ruta-misiones.png"))
const logo = await imageBytes(path.join(workspaceDir, "assets", "logo-alerta-en-rutas.png"))

// 1. Cover
{
  const s = p.slides.add()
  s.images.add({ blob: road, contentType: "image/png", alt: "Ruta rodeada de selva misionera, imagen conceptual generada", fit: "cover", position: { left: 0, top: 0, width: W, height: H } })
  s.images.add({ blob: logo, contentType: "image/png", alt: "Logo original de Alerta en Rutas", fit: "contain", position: { left: 76, top: 60, width: 100, height: 100 } })
  text(s, "Alerta en Rutas", 76, 260, 650, 90, 66, C.white, true)
  text(s, "Cómo funciona el proyecto y qué tecnologías usa", 80, 370, 635, 88, 29, C.white)
  text(s, "Presentación técnica · Misiones, Argentina", 80, 640, 600, 30, 18, C.white)
  s.speakerNotes.text = "Presentamos la aplicación web Alerta en Rutas. La imagen de la ruta es conceptual y fue generada con imagegen; no representa un incidente real. Logo original: apps/web/public/branding/alerta-en-rutas-logo.png."
}

// 2. Purpose
{
  const s = base("Qué resuelve", 2)
  text(s, "Una persona reporta un incidente vial. El equipo administrador decide a qué organismo enviarlo. Ese organismo recibe la asignación y registra el trabajo.", 80, 215, 1050, 260, 38, C.ink)
  text(s, "Ejemplo: una obstrucción en una ruta se deriva al organismo que cubre ese distrito.", 80, 558, 1040, 65, 25, C.amber, true)
  s.speakerNotes.text = "Explicar el caso sin términos técnicos. El sistema registra reportes ciudadanos, permite despacho por superadministrador y seguimiento por organismos operativos. Fuentes: data_proj/recomendacion_mvp.txt; packages/api/src/incidents.ts. El ejemplo es ilustrativo."
}

// 3. Users
{
  const s = base("Quién usa el sistema", 3)
  const cols = [80, 478, 876]
  const headings = ["Ciudadano", "Administrador", "Organismo"]
  const bodies = ["Reporta y consulta sus casos.", "Gestiona clientes y deriva reportes.", "Atiende casos de su institución."]
  for (let i = 0; i < 3; i++) {
    text(s, headings[i], cols[i], 236, 320, 58, 31, C.pine, true)
    box(s, cols[i], 310, 298, 2, C.line)
    text(s, bodies[i], cols[i], 344, 316, 186, 25, C.ink)
  }
  s.speakerNotes.text = "El ciudadano solo consulta sus propios reportes; el superadministrador gestiona el CRM y el despacho; la cuenta operativa pertenece a una organización activa. Fuentes: packages/api/src/auth.ts; packages/api/src/incident-access.ts; apps/web/src/components/WorkspaceShell.tsx."
}

// 4. Flow
{
  const s = base("Recorrido de un reporte", 4)
  const xs = [80, 378, 676, 974]
  const heads = ["Reportar", "Revisar", "Derivar", "Atender"]
  const copy = ["El ciudadano carga un reporte.", "El administrador evalúa el caso.", "Elige un organismo apto.", "La institución toma el caso."]
  box(s, 90, 291, 1080, 4, C.line)
  for (let i = 0; i < 4; i++) {
    box(s, xs[i], 276, 34, 34, C.amber)
    text(s, heads[i], xs[i], 346, 265, 52, 31, C.pine, true)
    text(s, copy[i], xs[i], 420, 265, 132, 22, C.ink)
  }
  s.speakerNotes.text = "El reporte se guarda; el superadministrador puede derivarlo a un organismo activo cuyo perfil acepta ese tipo de incidente y que cubre el distrito. El usuario operativo puede tomar la asignación. Fuente: packages/api/src/incidents.ts, procedimientos report, assign y claim."
}

// 5. Isolation
{
  const s = base("Dos bomberos, datos distintos", 5)
  text(s, "Mismo perfil de trabajo", 80, 213, 1100, 52, 30, C.amber, true)
  text(s, "Bomberos A", 80, 320, 430, 60, 38, C.pine, true)
  text(s, "Ve los incidentes asignados al organismo A.", 80, 393, 480, 130, 26, C.ink)
  text(s, "Bomberos B", 690, 320, 430, 60, 38, C.pine, true)
  text(s, "Ve los incidentes asignados al organismo B.", 690, 393, 480, 130, 26, C.ink)
  box(s, 620, 304, 2, 236, C.line)
  text(s, "El superadministrador puede consultar ambos.", 80, 575, 1050, 50, 25, C.amber, true)
  s.speakerNotes.text = "Ejemplo inventado para enseñar el permiso. Ambos organismos pueden tener la misma interfaz FIREFIGHTER. La API filtra por assignedOrganizationId, tipos compatibles y distritos cubiertos. El SUPER_ADMIN no aplica ese filtro. Fuentes: packages/api/src/incident-access.ts; packages/api/src/auth.ts; packages/api/src/organizations.ts."
}

// 6. Architecture
{
  const s = base("Arquitectura del sistema", 6, true)
  text(s, "Una aplicación web, con responsabilidades separadas", 80, 178, 1090, 55, 29, C.sand)
  const xs = [80, 440, 800]
  const hs = ["Navegador", "Servidor", "Base de datos"]
  const ds = ["Next.js y React muestran pantallas.", "tRPC valida permisos y procesa pedidos.", "Prisma consulta PostgreSQL."]
  for (let i = 0; i < 3; i++) {
    text(s, hs[i], xs[i], 318, 300, 60, 34, C.white, true)
    box(s, xs[i], 390, 305, 3, C.amber)
    text(s, ds[i], xs[i], 420, 300, 150, 24, C.white)
  }
  s.speakerNotes.text = "Arquitectura cliente-servidor dentro de un monolito modular y monorepo. El navegador llama a /api/trpc. La API corre del lado servidor y usa Prisma para PostgreSQL. No es una arquitectura de microservicios. Fuentes: apps/web/src/lib/trpc.tsx; apps/web/app/api/trpc/[trpc]/route.ts; packages/api/src; packages/db/prisma/schema.prisma; package.json."
}

// 7. Stack
{
  const s = base("Tecnologías y función", 7)
  const rows = [
    ["Pantallas", "Next.js 16.4.5 · React 19 · Tailwind CSS"],
    ["Comunicación", "tRPC · TanStack Query"],
    ["Datos", "Prisma · PostgreSQL"],
    ["Acceso y validación", "NextAuth · JWT · bcrypt · Zod"],
    ["Proyecto y ejecución", "pnpm · Turborepo · Docker Compose"],
  ]
  rows.forEach(([label, value], i) => {
    const y = 204 + i * 88
    text(s, label, 80, y, 310, 52, 25, C.amber, true)
    text(s, value, 407, y, 770, 65, 27, C.ink)
    box(s, 80, y + 68, 1090, 2, C.line)
  })
  s.speakerNotes.text = "La versión Next.js 16.4.5 quedó instalada y compiló en el checkout principal. La aplicación funcional es web. Expo permanece como scaffold sin lógica de negocio. Fuentes: apps/web/package.json; packages/api/package.json; packages/db/prisma/schema.prisma; package.json; compose.yaml; apps/mobile."
}

// 8. Data model
{
  const s = base("Modelo de datos", 8)
  text(s, "Organismo", 80, 265, 340, 58, 39, C.pine, true)
  text(s, "El cliente del CRM", 80, 335, 390, 45, 24, C.muted)
  box(s, 465, 276, 4, 270, C.amber)
  const ys = [242, 358, 474]
  const h = ["Usuarios", "Contactos", "Incidentes"]
  const d = ["Tienen cuenta y pueden iniciar sesión.", "Son personas de referencia del CRM.", "Pueden quedar asignados al organismo."]
  for (let i = 0; i < 3; i++) {
    box(s, 465, ys[i] + 24, 80, 3, C.amber)
    text(s, h[i], 579, ys[i], 500, 45, 30, C.pine, true)
    text(s, d[i], 579, ys[i] + 48, 600, 55, 22, C.ink)
  }
  s.speakerNotes.text = "El modelo Prisma distingue Organization, User, Contact e Incident. Contact.organizationId es una clave foránea hacia Organization.id. El contacto no necesariamente tiene acceso al sistema. El incidente puede asignarse a un organismo. Fuente: packages/db/prisma/schema.prisma. Diagrama original de referencia: data_proj/esquema_relacional_alerta_en_rutas.png."
}

// 9. Security
{
  const s = base("Acceso y seguridad", 9)
  const rows = [
    ["Sesión", "NextAuth comprueba quién hizo el pedido."],
    ["Permiso", "La API revisa el rol y el organismo de esa persona."],
    ["Contraseña", "bcrypt verifica un hash; el sistema no la recupera."],
    ["Intentos", "Tres fallos bloquean el login durante un minuto."],
  ]
  rows.forEach(([label, value], i) => {
    const y = 208 + i * 105
    text(s, label, 80, y, 280, 55, 31, C.amber, true)
    text(s, value, 390, y, 780, 75, 27, C.ink)
    box(s, 80, y + 83, 1090, 2, C.line)
  })
  s.speakerNotes.text = "El proyecto usa estrategia JWT de NextAuth. El servidor recupera el actor actual y la API exige autenticación o SUPER_ADMIN según cada operación. bcryptjs hashea y compara contraseñas. El contador de fallos se guarda en PostgreSQL; después de tres fallos, bloquea un minuto desde el tercero. Fuentes: apps/web/src/lib/auth.ts; apps/web/src/lib/current-actor.ts; packages/api/src/trpc.ts; packages/api/src/rate-limit.ts; packages/api/src/auth.ts."
}

// 10. Validation
{
  const s = base("Datos claros, errores claros", 10)
  text(s, "Zod comprueba cada campo antes de guardar.", 80, 207, 1050, 60, 34, C.pine, true)
  text(s, "Ejemplo: «123» no sirve como contraseña de registro.", 80, 319, 1080, 65, 30, C.ink)
  text(s, "El formulario pide al menos 12 caracteres.", 80, 397, 1050, 60, 28, C.amber, true)
  text(s, "Las pantallas de error explican cómo volver: 401, 403, 404 y 500.", 80, 555, 1080, 68, 25, C.muted)
  s.speakerNotes.text = "El schema de registro se comparte entre cliente y servidor. El usuario ve errores junto al campo y la API valida otra vez. Hay páginas visuales para 401, 403, 404 y 500. Límite observado: /crm sin sesión muestra la vista 401 pero la respuesta HTML es 200 por el renderizado de Next.js; la API protegida responde HTTP 401. Fuentes: packages/shared/src/index.ts; apps/web/src/components/RegisterForm.tsx; apps/web/app/unauthorized.tsx; apps/web/app/forbidden.tsx; apps/web/app/not-found.tsx; apps/web/app/error.tsx."
}

// 11. Tests
{
  const s = base("Pruebas automatizadas", 11, true)
  text(s, "3 de 3", 80, 198, 570, 124, 89, C.white, true)
  text(s, "tests pasaron contra el Docker local", 85, 319, 850, 68, 30, C.sand)
  text(s, "Registro inválido: HTTP 400", 80, 450, 890, 52, 25, C.white)
  text(s, "CRM sin sesión: HTTP 401", 80, 511, 890, 52, 25, C.white)
  text(s, "Login: bloqueo tras tres fallos", 80, 572, 890, 52, 25, C.white)
  s.speakerNotes.text = "Comando de demostración: pnpm test, con Docker local encendido. Son tres tests de integración HTTP. No existe todavía un reporte de cobertura; no afirmar porcentajes. Fuente: tests/api.test.mjs; package.json. Resultados verificados en el checkout principal después de actualizar Next.js."
}

// 12. CORS
{
  const s = base("CORS en este despliegue", 12)
  text(s, "La web y su API comparten la misma dirección.", 80, 214, 1080, 80, 35, C.pine, true)
  text(s, "Por eso, hoy no hace falta autorizar otro origen.", 80, 314, 1080, 65, 28, C.ink)
  box(s, 80, 430, 1080, 3, C.amber)
  text(s, "Si la web se publica en otro dominio, la API deberá permitir ese dominio de forma explícita.", 80, 474, 1080, 112, 27, C.ink)
  s.speakerNotes.text = "CORS es una regla que aplica el navegador cuando una página intenta leer una respuesta de otro origen. La web actual llama a /api/trpc mediante URL relativa. No hay configuración CORS de orígenes externos. Si en el futuro se separan dominios, configurar una lista de orígenes permitidos y OPTIONS; con cookies de sesión, no usar Access-Control-Allow-Origin: *. Fuentes: apps/web/src/lib/trpc.tsx; MDN https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS."
}

// 13. Current status
{
  const s = base("Estado actual", 13)
  text(s, "Funciona", 80, 216, 460, 62, 37, C.green, true)
  text(s, "Reportes, derivaciones, CRM, permisos por organismo y pruebas HTTP.", 80, 291, 470, 215, 26, C.ink)
  text(s, "Queda pendiente", 665, 216, 520, 62, 37, C.amber, true)
  text(s, "Medir cobertura de tests. La app móvil Expo sigue como base vacía.", 665, 291, 510, 215, 26, C.ink)
  box(s, 620, 206, 2, 344, C.line)
  text(s, "La demostración puede cerrar con: pnpm test", 80, 579, 1090, 58, 25, C.pine, true)
  s.speakerNotes.text = "Mostrar el producto real y decir con claridad qué está implementado. Expo es un scaffold sin lógica. No hay reporte de cobertura. La app web y PostgreSQL corren con Docker Compose. Fuentes: apps/mobile; tests/api.test.mjs; compose.yaml; README.md."
}

await fs.mkdir(path.join(workspaceDir, ".codex-finalizer"), { recursive: true })
await fs.mkdir(path.join(workspaceDir, "output"), { recursive: true })
for (const [i, slide] of p.slides.items.entries()) {
  const png = await p.export({ slide, format: "png", scale: 1 })
  await fs.writeFile(path.join(workspaceDir, ".build", `slide-${String(i + 1).padStart(2, "0")}.png`), new Uint8Array(await png.arrayBuffer()))
}
const { finalizePresentation } = await import(pathToFileURL(path.join(SKILL_DIR, "container_tools/artifact_tool_utils.mjs")).href)
const candidatePath = path.join(workspaceDir, ".codex-finalizer", "candidate.pptx")
await (await PresentationFile.exportPptx(p)).save(candidatePath)
const result = await finalizePresentation({
  workspaceDir,
  candidatePath,
  finalPath: FINAL_PPTX,
  pythonExecutable: RUNTIME_PYTHON,
  integrityValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_package_integrity.py"),
  layoutValidatorPath: path.join(SKILL_DIR, "container_tools/inspect_presentation_layout_geometry.py"),
  layoutArgs: ["--expected-slide-size-emu", "12192000,6858000", "--validate-heading-fit"],
  explicitTotalSlideCount: 13,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  fontPolicy: { basis: "design", families: [FONT] },
  verifyArtifactToolImport: true,
  receiptPath: path.join(workspaceDir, ".codex-finalizer", "validation-final.json"),
})
console.log(JSON.stringify({ final: FINAL_PPTX, result }))
