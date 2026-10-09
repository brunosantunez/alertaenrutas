import path from "node:path"

export function incidentPhotoDirectory(): string {
  const configuredDirectory = process.env.INCIDENT_UPLOAD_DIR
  if (!configuredDirectory) {
    throw new Error("INCIDENT_UPLOAD_DIR is required for incident photo storage")
  }
  return path.resolve(configuredDirectory)
}
