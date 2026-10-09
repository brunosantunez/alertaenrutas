import { redirect } from "next/navigation"
import { getCurrentActor } from "@/lib/current-actor"

export default async function HomePage() {
  const actor = await getCurrentActor()
  redirect(actor?.role === "SUPER_ADMIN" ? "/crm" : actor?.role === "CITIZEN" ? (actor.profileComplete ? "/mis-reportes" : "/mi-perfil") : actor ? "/inicio" : "/login")
}
