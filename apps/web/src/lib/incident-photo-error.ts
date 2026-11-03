import { z } from "zod"

const photoErrorSchema = z.object({ error: z.string() })

export async function readIncidentPhotoError(response: Response): Promise<string> {
  const body: unknown = await response.json()
  const parsedBody = photoErrorSchema.safeParse(body)
  if (!parsedBody.success) {
    throw new Error(`No se pudo cargar la foto (código ${response.status}); el servidor no indicó el motivo.`)
  }
  return parsedBody.data.error
}
