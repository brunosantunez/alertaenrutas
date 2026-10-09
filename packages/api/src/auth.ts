import { compare } from "bcryptjs"
import { getDb } from "@alerta/db"
import type { OperationalProfile } from "@alerta/shared"

export type Actor =
  | {
      id: string
      name: string
      email: string
      role: "SUPER_ADMIN"
      organizationId: null
      organizationName: null
      profile: null
    }
  | {
      id: string
      name: string
      email: string
      role: "ORGANIZATION_USER"
      organizationId: string
      organizationName: string
      profile: OperationalProfile
    }
  | {
      id: string
      name: string
      email: string
      role: "CITIZEN"
      organizationId: null
      organizationName: null
      profile: null
      profileComplete: boolean
    }

export async function getActorById(userId: string): Promise<Actor | null> {
  const user = await getDb().user.findUnique({
    where: { id: userId },
    include: { organization: true },
  })
  if (!user || !user.active) return null

  if (user.role === "SUPER_ADMIN") {
    if (user.organizationId !== null) {
      throw new Error(`Super admin ${user.id} has an organization assignment`)
    }
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: "SUPER_ADMIN",
      organizationId: null,
      organizationName: null,
      profile: null,
    }
  }

  if (user.role === "CITIZEN") {
    if (user.organizationId !== null) {
      throw new Error(`Citizen ${user.id} has an organization assignment`)
    }
    return {
      id: user.id,
      name: user.lastName ? `${user.name} ${user.lastName}` : user.name,
      email: user.email,
      role: "CITIZEN",
      organizationId: null,
      organizationName: null,
      profile: null,
      profileComplete: Boolean(user.lastName && user.dni && user.phone && user.sex && user.birthDate && user.residence),
    }
  }

  const organization = user.organization
  if (!organization || organization.status !== "ACTIVE") return null
  if (!organization.profile) {
    throw new Error(`Active organization ${organization.id} has no operational profile`)
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: "ORGANIZATION_USER",
    organizationId: organization.id,
    organizationName: organization.name,
    profile: organization.profile,
  }
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<Actor | null> {
  const user = await getDb().user.findUnique({
    where: { email: email.trim().toLowerCase() },
  })
  if (!user || !user.active) return null
  if (!(await compare(password, user.passwordHash))) return null
  return getActorById(user.id)
}
