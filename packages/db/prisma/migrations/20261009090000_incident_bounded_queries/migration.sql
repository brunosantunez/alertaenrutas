CREATE INDEX "Incident_createdAt_id_idx" ON "Incident"("createdAt", "id");
CREATE INDEX "Incident_status_severity_createdAt_id_idx" ON "Incident"("status", "severity", "createdAt", "id");
CREATE INDEX "Incident_latitude_longitude_idx" ON "Incident"("latitude", "longitude");
