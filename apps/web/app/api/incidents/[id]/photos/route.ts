import { randomUUID } from "node:crypto"
import { mkdir, unlink, writeFile } from "node:fs/promises"
import path from "node:path"
import { consumeRateLimit, requireVisibleIncident } from "@alerta/api"
import { getDb } from "@alerta/db"
import { isTerminalIncidentStatus } from "@alerta/shared"
import { TRPCError } from "@trpc/server"
import { getCurrentActor } from "@/lib/current-actor"
import { incidentPhotoDirectory } from "@/lib/incident-photos"

const maximumPhotoBytes = 5 * 1024 * 1024

function imageExtension(bytes: Uint8Array): { extension: string; mimeType: string } | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { extension: "jpg", mimeType: "image/jpeg" }
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) {
    return { extension: "png", mimeType: "image/png" }
  }
  if (bytes.length >= 12 && new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" && new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP") {
    return { extension: "webp", mimeType: "image/webp" }
  }
  return null
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response> {
  const actor = await getCurrentActor()
  if (!actor) return Response.json({ error: "Sign in to upload a photo" }, { status: 401 })
  const { id } = await context.params
  let incident: Awaited<ReturnType<typeof requireVisibleIncident>>
  try {
    incident = await requireVisibleIncident(actor, id)
  } catch (error) {
    if (error instanceof TRPCError && error.code === "NOT_FOUND") {
      return Response.json({ error: `Incident ${id} is not available to this account` }, { status: 404 })
    }
    throw error
  }
  if (isTerminalIncidentStatus(incident.status)) {
    return Response.json({ error: `La alerta AR-${incident.number} está cerrada y no admite más fotos` }, { status: 409 })
  }
  if (actor.role === "ORGANIZATION_USER" && incident.assignedUserId !== actor.id) {
    return Response.json({ error: `Tomá la asignación de AR-${incident.number} antes de agregar fotos` }, { status: 403 })
  }
  const limit = await consumeRateLimit("incident-photo", actor.id, 12, 60 * 60 * 1000)
  if (!limit.allowed) return Response.json({ error: `Alcanzaste el límite de 12 cargas de fotos por hora. Probá nuevamente en ${Math.ceil(limit.retryAfterSeconds / 60)} minutos` }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } })
  const photoCount = await getDb().incidentPhoto.count({ where: { incidentId: id } })
  if (photoCount >= 3) return Response.json({ error: `Incident ${id} already has three photos` }, { status: 409 })

  const form = await request.formData()
  const photo = form.get("photo")
  const description = form.get("description")
  if (!(photo instanceof File)) return Response.json({ error: "A photo file is required" }, { status: 400 })
  if (description !== null && (typeof description !== "string" || description.trim().length > 255)) {
    return Response.json({ error: "Photo description must contain at most 255 characters" }, { status: 400 })
  }
  if (photo.size === 0 || photo.size > maximumPhotoBytes) {
    return Response.json({ error: `Photo size must be between 1 and ${maximumPhotoBytes} bytes` }, { status: 400 })
  }
  const bytes = new Uint8Array(await photo.arrayBuffer())
  const format = imageExtension(bytes)
  if (!format || photo.type !== format.mimeType) {
    return Response.json({ error: "Photo must be a valid JPEG, PNG or WebP image" }, { status: 400 })
  }
  const storageKey = `${randomUUID()}.${format.extension}`
  const uploadDirectory = incidentPhotoDirectory()
  const filePath = path.join(/* turbopackIgnore: true */ uploadDirectory, storageKey)
  await mkdir(uploadDirectory, { recursive: true })
  await writeFile(filePath, bytes, { flag: "wx" })
  try {
    const saved = await getDb().incidentPhoto.create({
      data: {
        incidentId: id,
        uploadedById: actor.id,
        storageKey,
        originalName: photo.name.slice(0, 255),
        description: typeof description === "string" && description.trim() ? description.trim() : null,
        mimeType: format.mimeType,
        byteSize: photo.size,
      },
    })
    return Response.json({ id: saved.id, originalName: saved.originalName }, { status: 201 })
  } catch (error) {
    await unlink(filePath)
    throw error
  }
}
