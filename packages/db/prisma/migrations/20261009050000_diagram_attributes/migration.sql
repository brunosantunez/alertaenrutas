CREATE TYPE "ContactType" AS ENUM ('INSTITUTIONAL', 'COMMERCIAL', 'TECHNICAL', 'OTHER');
CREATE TYPE "ContactStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "CitizenSex" AS ENUM ('FEMALE', 'MALE', 'X', 'UNDISCLOSED');
CREATE TYPE "InteractionStatus" AS ENUM ('OPEN', 'CLOSED');

ALTER TABLE "Contact"
  ADD COLUMN "lastName" VARCHAR(160),
  ADD COLUMN "type" "ContactType" NOT NULL DEFAULT 'INSTITUTIONAL',
  ADD COLUMN "status" "ContactStatus" NOT NULL DEFAULT 'ACTIVE';

ALTER TABLE "User"
  ADD COLUMN "lastName" VARCHAR(160),
  ADD COLUMN "dni" VARCHAR(10),
  ADD COLUMN "phone" VARCHAR(30),
  ADD COLUMN "sex" "CitizenSex",
  ADD COLUMN "birthDate" DATE,
  ADD COLUMN "residence" VARCHAR(200);
CREATE UNIQUE INDEX "User_dni_key" ON "User"("dni");

ALTER TABLE "District"
  ADD COLUMN "description" TEXT,
  ADD COLUMN "province" VARCHAR(100) NOT NULL DEFAULT 'Misiones';

ALTER TABLE "IncidentType" ADD COLUMN "description" VARCHAR(255);
ALTER TABLE "Incident"
  ADD COLUMN "route" VARCHAR(50),
  ADD COLUMN "kilometer" DECIMAL(8,2);
ALTER TABLE "IncidentPhoto" ADD COLUMN "description" VARCHAR(255);

ALTER TABLE "Interaction" ADD COLUMN "status" "InteractionStatus" NOT NULL DEFAULT 'OPEN';

ALTER TABLE "Opportunity"
  ADD COLUMN "estimatedAmount" DECIMAL(12,2),
  ADD COLUMN "currencyCode" VARCHAR(3),
  ADD COLUMN "probability" INTEGER,
  ADD COLUMN "expectedCloseOn" DATE;
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_probability_check" CHECK ("probability" IS NULL OR "probability" BETWEEN 0 AND 100);
ALTER TABLE "Opportunity" ADD CONSTRAINT "Opportunity_amount_currency_check" CHECK (("estimatedAmount" IS NULL AND "currencyCode" IS NULL) OR ("estimatedAmount" IS NOT NULL AND "currencyCode" IS NOT NULL AND "estimatedAmount" >= 0));

ALTER TABLE "FollowUpTask" ADD COLUMN "incidentId" UUID;
CREATE INDEX "FollowUpTask_incidentId_idx" ON "FollowUpTask"("incidentId");
ALTER TABLE "FollowUpTask" ADD CONSTRAINT "FollowUpTask_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
