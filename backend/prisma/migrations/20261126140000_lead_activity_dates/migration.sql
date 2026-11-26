-- When each piece of activity happened, so the dashboards can count it
-- inside a period (spec §10).
ALTER TABLE "Lead" ADD COLUMN "statusChangedAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN "coldEmailAt" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN "linkedinAt" TIMESTAMP(3);

-- Existing leads: the best date there is is the last update.
UPDATE "Lead" SET "statusChangedAt" = "updatedAt" WHERE "status" <> 'STRANGER';
UPDATE "Lead" SET "coldEmailAt" = "updatedAt" WHERE "coldEmail";
UPDATE "Lead" SET "linkedinAt" = "updatedAt" WHERE "linkedin";
