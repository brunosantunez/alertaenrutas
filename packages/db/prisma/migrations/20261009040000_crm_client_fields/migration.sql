CREATE TYPE "ClientPersonType" AS ENUM ('NATURAL_PERSON', 'LEGAL_ENTITY');

ALTER TABLE "Organization"
ADD COLUMN "legalName" VARCHAR(160),
ADD COLUMN "personType" "ClientPersonType" NOT NULL DEFAULT 'LEGAL_ENTITY',
ADD COLUMN "taxId" VARCHAR(15),
ADD COLUMN "email" VARCHAR(255),
ADD COLUMN "phone" VARCHAR(30),
ADD COLUMN "address" VARCHAR(200),
ADD COLUMN "primaryDistrictId" UUID,
ADD COLUMN "crmOwnerId" UUID,
ADD COLUMN "registeredOn" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Organization" SET "legalName" = "name", "registeredOn" = "createdAt"::date;
ALTER TABLE "Organization" ALTER COLUMN "legalName" SET NOT NULL;

CREATE UNIQUE INDEX "Organization_taxId_key" ON "Organization"("taxId");
CREATE INDEX "Organization_primaryDistrictId_idx" ON "Organization"("primaryDistrictId");
CREATE INDEX "Organization_crmOwnerId_idx" ON "Organization"("crmOwnerId");

ALTER TABLE "Organization" ADD CONSTRAINT "Organization_primaryDistrictId_fkey" FOREIGN KEY ("primaryDistrictId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_crmOwnerId_fkey" FOREIGN KEY ("crmOwnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
