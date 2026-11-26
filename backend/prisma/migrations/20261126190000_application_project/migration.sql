-- GV project per application, and an index for the country filter (spec §11).
ALTER TABLE "Application" ADD COLUMN "project" TEXT;
CREATE INDEX "Application_departmentId_homeMc_idx" ON "Application"("departmentId", "homeMc");
