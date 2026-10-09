import { createHash } from "node:crypto"
import { getDb } from "@alerta/db"

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number }

export async function consumeRateLimit(scope: string, identity: string, maximum: number, windowMilliseconds: number): Promise<RateLimitResult> {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + windowMilliseconds)
  const digest = createHash("sha256").update(identity.trim().toLowerCase()).digest("hex")
  const key = `${scope}:${digest}`
  const rows = await getDb().$queryRaw<Array<{ count: number; expiresAt: Date }>>`
    INSERT INTO "RateLimitWindow" ("key", "count", "expiresAt")
    VALUES (${key}, 1, ${expiresAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitWindow"."expiresAt" <= ${now} THEN 1 ELSE "RateLimitWindow"."count" + 1 END,
      "expiresAt" = CASE WHEN "RateLimitWindow"."expiresAt" <= ${now} THEN ${expiresAt} ELSE "RateLimitWindow"."expiresAt" END
    RETURNING "count", "expiresAt"
  `
  const current = rows[0]
  if (!current) throw new Error(`Rate limit counter ${scope} did not return a database row`)
  await getDb().rateLimitWindow.deleteMany({ where: { expiresAt: { lt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } } })
  return { allowed: current.count <= maximum, retryAfterSeconds: Math.max(1, Math.ceil((current.expiresAt.getTime() - now.getTime()) / 1000)) }
}
