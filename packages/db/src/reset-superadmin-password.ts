import "dotenv/config"
import { hash } from "bcryptjs"
import { getDb } from "./index"

const email: string | undefined = process.env.SUPER_ADMIN_EMAIL
const password: string | undefined = process.env.SUPER_ADMIN_PASSWORD

if (!email || !password || password.length < 12 || password.length > 128) {
  throw new Error(
    "Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD (12 to 128 characters) before resetting the password",
  )
}

const normalizedEmail: string = email.trim().toLowerCase()
const db = getDb()
const user = await db.user.findUnique({ where: { email: normalizedEmail } })

if (!user || user.role !== "SUPER_ADMIN" || user.organizationId !== null) {
  throw new Error(`User ${normalizedEmail} is not an existing platform super admin`)
}

await db.user.update({
  where: { id: user.id },
  data: { passwordHash: await hash(password, 12) },
})
await db.$disconnect()

process.stdout.write(`Password updated for ${normalizedEmail}\n`)
