ALTER TABLE "Incident"
  ADD COLUMN "publicReason" VARCHAR(500),
  ADD COLUMN "duplicateOfId" UUID;

CREATE INDEX "Incident_duplicateOfId_idx" ON "Incident"("duplicateOfId");
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_duplicateOfId_fkey"
  FOREIGN KEY ("duplicateOfId") REFERENCES "Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_disposition_check" CHECK (
  ("status" = 'DISMISSED' AND "publicReason" IS NOT NULL AND length(btrim("publicReason")) >= 5 AND "duplicateOfId" IS NULL)
  OR ("status" = 'DUPLICATE' AND "publicReason" IS NOT NULL AND length(btrim("publicReason")) >= 5 AND "duplicateOfId" IS NOT NULL AND "duplicateOfId" <> "id")
  OR ("status" NOT IN ('DISMISSED', 'DUPLICATE') AND "publicReason" IS NULL AND "duplicateOfId" IS NULL)
);

CREATE TABLE "RateLimitWindow" (
  "key" VARCHAR(120) NOT NULL,
  "count" INTEGER NOT NULL,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "RateLimitWindow_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "RateLimitWindow_expiresAt_idx" ON "RateLimitWindow"("expiresAt");
