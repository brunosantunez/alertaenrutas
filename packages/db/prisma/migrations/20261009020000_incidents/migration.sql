ALTER TYPE "PlatformRole" ADD VALUE 'CITIZEN';

CREATE TYPE "IncidentKind" AS ENUM ('ACCIDENT', 'ANIMAL_ON_ROAD', 'OBSTRUCTION', 'FIRE', 'PROTECTED_FAUNA', 'INFRASTRUCTURE');
CREATE TYPE "IncidentSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE "IncidentStatus" AS ENUM ('PENDING', 'REVIEWING', 'IN_PROGRESS', 'RESOLVED');

CREATE TABLE "District" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "IncidentType" (
    "id" UUID NOT NULL,
    "code" "IncidentKind" NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "IncidentType_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Incident" (
    "id" UUID NOT NULL,
    "number" SERIAL NOT NULL,
    "districtId" UUID NOT NULL,
    "incidentTypeId" UUID NOT NULL,
    "reportedById" UUID NOT NULL,
    "assignedOrganizationId" UUID,
    "assignedUserId" UUID,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(4000) NOT NULL,
    "location" VARCHAR(255) NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "severity" "IncidentSeverity" NOT NULL DEFAULT 'MEDIUM',
    "status" "IncidentStatus" NOT NULL DEFAULT 'PENDING',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "IncidentAssignment" (
    "id" UUID NOT NULL,
    "incidentId" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "assignedUserId" UUID,
    "assignedById" UUID NOT NULL,
    "note" VARCHAR(1000),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IncidentAssignment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "IncidentStatusHistory" (
    "id" UUID NOT NULL,
    "incidentId" UUID NOT NULL,
    "changedById" UUID NOT NULL,
    "fromStatus" "IncidentStatus",
    "toStatus" "IncidentStatus" NOT NULL,
    "note" VARCHAR(1000),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IncidentStatusHistory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "IncidentPhoto" (
    "id" UUID NOT NULL,
    "incidentId" UUID NOT NULL,
    "uploadedById" UUID NOT NULL,
    "storageKey" VARCHAR(120) NOT NULL,
    "originalName" VARCHAR(255) NOT NULL,
    "mimeType" VARCHAR(40) NOT NULL,
    "byteSize" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "IncidentPhoto_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "District_name_key" ON "District"("name");
CREATE UNIQUE INDEX "IncidentType_code_key" ON "IncidentType"("code");
CREATE UNIQUE INDEX "Incident_number_key" ON "Incident"("number");
CREATE INDEX "Incident_districtId_status_idx" ON "Incident"("districtId", "status");
CREATE INDEX "Incident_incidentTypeId_status_idx" ON "Incident"("incidentTypeId", "status");
CREATE INDEX "Incident_assignedOrganizationId_status_idx" ON "Incident"("assignedOrganizationId", "status");
CREATE INDEX "Incident_reportedById_createdAt_idx" ON "Incident"("reportedById", "createdAt");
CREATE INDEX "IncidentAssignment_incidentId_createdAt_idx" ON "IncidentAssignment"("incidentId", "createdAt");
CREATE INDEX "IncidentAssignment_organizationId_idx" ON "IncidentAssignment"("organizationId");
CREATE INDEX "IncidentAssignment_assignedUserId_idx" ON "IncidentAssignment"("assignedUserId");
CREATE INDEX "IncidentAssignment_assignedById_idx" ON "IncidentAssignment"("assignedById");
CREATE INDEX "IncidentStatusHistory_incidentId_createdAt_idx" ON "IncidentStatusHistory"("incidentId", "createdAt");
CREATE INDEX "IncidentStatusHistory_changedById_idx" ON "IncidentStatusHistory"("changedById");
CREATE UNIQUE INDEX "IncidentPhoto_storageKey_key" ON "IncidentPhoto"("storageKey");
CREATE INDEX "IncidentPhoto_incidentId_createdAt_idx" ON "IncidentPhoto"("incidentId", "createdAt");
CREATE INDEX "IncidentPhoto_uploadedById_idx" ON "IncidentPhoto"("uploadedById");

ALTER TABLE "Incident" ADD CONSTRAINT "Incident_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_incidentTypeId_fkey" FOREIGN KEY ("incidentTypeId") REFERENCES "IncidentType"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_assignedOrganizationId_fkey" FOREIGN KEY ("assignedOrganizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Incident" ADD CONSTRAINT "Incident_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncidentAssignment" ADD CONSTRAINT "IncidentAssignment_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncidentAssignment" ADD CONSTRAINT "IncidentAssignment_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncidentAssignment" ADD CONSTRAINT "IncidentAssignment_assignedUserId_fkey" FOREIGN KEY ("assignedUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncidentAssignment" ADD CONSTRAINT "IncidentAssignment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncidentStatusHistory" ADD CONSTRAINT "IncidentStatusHistory_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncidentStatusHistory" ADD CONSTRAINT "IncidentStatusHistory_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncidentPhoto" ADD CONSTRAINT "IncidentPhoto_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "IncidentPhoto" ADD CONSTRAINT "IncidentPhoto_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
