import "dotenv/config"
import { hash } from "bcryptjs"
import { getDb } from "./index"

async function seedSuperAdmin(): Promise<void> {
  const email: string | undefined = process.env.SUPER_ADMIN_EMAIL
  const password: string | undefined = process.env.SUPER_ADMIN_PASSWORD
  if (!email || !password || password.length < 12) {
    throw new Error(
      "Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD (at least 12 characters) before seeding",
    )
  }

  const db = getDb()
  const existing = await db.user.findUnique({ where: { email: email.toLowerCase() } })
  if (existing) {
    if (existing.role !== "SUPER_ADMIN" || existing.organizationId !== null) {
      throw new Error(`User ${email} already exists and is not a platform super admin`)
    }
    return
  }

  await db.user.create({
    data: {
      name: "Super administrador",
      email: email.toLowerCase(),
      passwordHash: await hash(password, 12),
      role: "SUPER_ADMIN",
    },
  })
}

await seedSuperAdmin()

const incidentTypes = [
  { code: "ACCIDENT", name: "Accidente", description: "Colisión, vuelco o siniestro vial que requiere asistencia." },
  { code: "ANIMAL_ON_ROAD", name: "Animal en calzada", description: "Animal sobre la vía o muy próximo al tránsito." },
  { code: "OBSTRUCTION", name: "Obstáculo", description: "Objeto, árbol o material que bloquea la circulación." },
  { code: "FIRE", name: "Incendio", description: "Fuego visible junto a la ruta o con riesgo para la circulación." },
  { code: "PROTECTED_FAUNA", name: "Fauna protegida", description: "Ejemplar de fauna silvestre que necesita intervención especializada." },
  { code: "INFRASTRUCTURE", name: "Infraestructura", description: "Daño en calzada, señalización, puente o instalación vial." },
] as const

for (const incidentType of incidentTypes) {
  await getDb().incidentType.upsert({
    where: { code: incidentType.code },
    create: incidentType,
    update: { name: incidentType.name, description: incidentType.description },
  })
}
