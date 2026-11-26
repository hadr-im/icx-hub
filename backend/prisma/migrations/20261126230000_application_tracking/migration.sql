-- Applicant tracking by the assigned member (spec §11).
ALTER TABLE "Application" ADD COLUMN "contacted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Application" ADD COLUMN "processGroup" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Application" ADD COLUMN "moralInterview" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Application" ADD COLUMN "technicalInterview" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Application" ADD COLUMN "task" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Application" ADD COLUMN "introVideo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Application" ADD COLUMN "notes" TEXT;
CREATE INDEX "Application_assignedMemberId_appliedAt_idx" ON "Application"("assignedMemberId", "appliedAt");
