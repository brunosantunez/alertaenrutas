CREATE TABLE "OrganizationDistrict" (
    "organizationId" UUID NOT NULL,
    "districtId" UUID NOT NULL,
    CONSTRAINT "OrganizationDistrict_pkey" PRIMARY KEY ("organizationId", "districtId")
);

CREATE INDEX "OrganizationDistrict_districtId_idx" ON "OrganizationDistrict"("districtId");

ALTER TABLE "OrganizationDistrict" ADD CONSTRAINT "OrganizationDistrict_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "OrganizationDistrict" ADD CONSTRAINT "OrganizationDistrict_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
