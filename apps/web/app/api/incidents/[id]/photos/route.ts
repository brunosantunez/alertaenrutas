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
  if (!actor) return Response.json({ error: "Iniciá sesión para subir una foto." }, { status: 401 })
  const { id } = await context.params
  let incident: Awaited<ReturnType<typeof requireVisibleIncident>>
  try {
    incident = await requireVisibleIncident(actor, id)
  } catch (error) {
    if (error instanceof TRPCError && error.code === "NOT_FOUND") {
      return Response.json({ error: "La alerta no está disponible para tu cuenta." }, { status: 404 })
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
  const form = await request.formData()
  const photo = form.get("photo")
  const description = form.get("description")
  if (!(photo instanceof File)) return Response.json({ error: "Seleccioná una foto para subir." }, { status: 400 })
  if (description !== null && (typeof description !== "string" || description.trim().length > 255)) {
    return Response.json({ error: "La descripción de la foto no puede superar los 255 caracteres." }, { status: 400 })
  }
  if (photo.size === 0 || photo.size > maximumPhotoBytes) {
    return Response.json({ error: "La foto debe pesar más de 0 y hasta 5 MB." }, { status: 400 })
  }
  const bytes = new Uint8Array(await photo.arrayBuffer())
  const format = imageExtension(bytes)
  if (!format || photo.type !== format.mimeType) {
    return Response.json({ error: "El archivo debe ser una imagen JPEG, PNG o WebP válida." }, { status: 400 })
  }
  const storageKey = `${randomUUID()}.${format.extension}`
  const uploadDirectory = incidentPhotoDirectory()
  const filePath = path.join(/* turbopackIgnore: true */ uploadDirectory, storageKey)
  await mkdir(uploadDirectory, { recursive: true })
  await writeFile(filePath, bytes, { flag: "wx" })
  try {
    const saved = await getDb().$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Incident" WHERE "id" = ${id}::uuid FOR UPDATE`
      const current = await tx.incident.findUniqueOrThrow({ where: { id } })
      if (isTerminalIncidentStatus(current.status)) {
        throw new TRPCError({ code: "CONFLICT", message: `La alerta AR-${current.number} está cerrada y no admite más fotos.` })
      }
      if (actor.role === "ORGANIZATION_USER" && (current.assignedOrganizationId !== actor.organizationId || current.assignedUserId !== actor.id)) {
        throw new TRPCError({ code: "FORBIDDEN", message: `La asignación de AR-${current.number} cambió. Recargá la ficha antes de agregar fotos.` })
      }
      if (actor.role === "CITIZEN" && current.reportedById !== actor.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "La alerta no está disponible para tu cuenta." })
      }
      const photoCount = await tx.incidentPhoto.count({ where: { incidentId: id } })
      if (photoCount >= 3) {
        throw new TRPCError({ code: "CONFLICT", message: `La alerta AR-${current.number} ya tiene el máximo de 3 fotos.` })
      }
      return tx.incidentPhoto.create({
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
    })
    return Response.json({ id: saved.id, originalName: saved.originalName }, { status: 201 })
  } catch (error) {
    await unlink(filePath)
    if (error instanceof TRPCError && ["CONFLICT", "FORBIDDEN", "NOT_FOUND"].includes(error.code)) {
      const status = error.code === "CONFLICT" ? 409 : error.code === "FORBIDDEN" ? 403 : 404
      return Response.json({ error: error.message }, { status })
    }
    throw error
  }
}
