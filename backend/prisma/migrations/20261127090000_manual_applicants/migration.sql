-- Manual applicants (offline process) and linking them to EXPA applications (spec §11).
-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "addedById" TEXT,
ADD COLUMN     "linkedToId" TEXT,
ADD COLUMN     "manual" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "preLinkState" JSONB,
ALTER COLUMN "personId" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Application_linkedToId_key" ON "Application"("linkedToId");

-- CreateIndex
CREATE INDEX "Application_departmentId_manual_idx" ON "Application"("departmentId", "manual");

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_addedById_fkey" FOREIGN KEY ("addedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_linkedToId_fkey" FOREIGN KEY ("linkedToId") REFERENCES "Application"("id") ON DELETE SET NULL ON UPDATE CASCADE;

