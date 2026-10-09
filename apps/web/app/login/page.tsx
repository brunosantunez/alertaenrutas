import { redirect } from "next/navigation"
import { LoginForm } from "@/components/LoginForm"
import { getCurrentActor } from "@/lib/current-actor"

export default async function LoginPage() {
  const actor = await getCurrentActor()
  if (actor) redirect(actor.role === "SUPER_ADMIN" ? "/crm" : actor.role === "CITIZEN" ? "/mis-reportes" : "/inicio")
  return <LoginForm />
}
