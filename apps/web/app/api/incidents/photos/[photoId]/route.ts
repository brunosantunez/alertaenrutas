import { readFile } from "node:fs/promises"
import path from "node:path"
import { requireVisibleIncident } from "@alerta/api"
import { getDb } from "@alerta/db"
import { TRPCError } from "@trpc/server"
import { getCurrentActor } from "@/lib/current-actor"
import { incidentPhotoDirectory } from "@/lib/incident-photos"

export async function GET(_request: Request, context: { params: Promise<{ photoId: string }> }): Promise<Response> {
  const actor = await getCurrentActor()
  if (!actor) return Response.json({ error: "Sign in to view a photo" }, { status: 401 })
  const { photoId } = await context.params
  const photo = await getDb().incidentPhoto.findUnique({ where: { id: photoId } })
  if (!photo) return Response.json({ error: `Photo ${photoId} was not found` }, { status: 404 })
  try {
    await requireVisibleIncident(actor, photo.incidentId)
  } catch (error) {
    if (error instanceof TRPCError && error.code === "NOT_FOUND") {
      return Response.json({ error: `Photo ${photoId} is not available to this account` }, { status: 404 })
    }
    throw error
  }
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(photo.storageKey)) {
    throw new Error(`Photo ${photo.id} has an invalid storage key`)
  }
  const file = await readFile(path.join(/* turbopackIgnore: true */ incidentPhotoDirectory(), photo.storageKey))
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": photo.mimeType,
      "Content-Length": String(photo.byteSize),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
