import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "./generated/client"

type PrismaStore = typeof globalThis & { alertaPrisma?: PrismaClient }

export function getDb(): PrismaClient {
  const connectionString: string | undefined = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to connect to PostgreSQL")
  }

  const store: PrismaStore = globalThis as PrismaStore
  if (!store.alertaPrisma) {
    store.alertaPrisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString }),
    })
  }
  return store.alertaPrisma
}

export { Prisma, PrismaClient } from "./generated/client"
export type { Organization, Contact, User } from "./generated/client"
