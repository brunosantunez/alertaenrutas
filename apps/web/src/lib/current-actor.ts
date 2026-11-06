import { getActorById, type Actor } from "@alerta/api"
import { forbidden, unauthorized } from "next/navigation"
import { auth } from "./auth"

export async function getCurrentActor(): Promise<Actor | null> {
  const session = await auth()
  const userId = session?.user?.id
  return userId ? getActorById(userId) : null
}

export async function requireActor(): Promise<Actor> {
  const actor = await getCurrentActor()
  if (!actor) unauthorized()
  return actor
}

export async function requireSuperAdmin(): Promise<Extract<Actor, { role: "SUPER_ADMIN" }>> {
  const actor = await requireActor()
  if (actor.role !== "SUPER_ADMIN") forbidden()
  return actor
}
