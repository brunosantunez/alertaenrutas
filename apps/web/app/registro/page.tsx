import { redirect } from "next/navigation"
import { RegisterForm } from "@/components/RegisterForm"
import { getCurrentActor } from "@/lib/current-actor"

export default async function RegistroPage() {
  const actor = await getCurrentActor()
  if (actor) redirect(actor.role === "CITIZEN" ? "/mis-reportes" : actor.role === "SUPER_ADMIN" ? "/crm" : "/inicio")
  return <RegisterForm />
}
