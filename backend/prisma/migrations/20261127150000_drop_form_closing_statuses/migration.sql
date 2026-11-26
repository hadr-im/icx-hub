-- "Form Sent" and "Form Filled" are no longer closing statuses. Leads that
-- had one go back to no closing status (and no closing date).
UPDATE "Lead" SET "closingStatus" = NULL, "closingDate" = NULL
WHERE "closingStatus" IN ('FORM_SENT', 'FORM_FILLED');

-- AlterEnum
ALTER TYPE "ClosingStatus" RENAME TO "ClosingStatus_old";
CREATE TYPE "ClosingStatus" AS ENUM ('CLOSED_WON', 'CLOSED_LOST', 'CLOSING_WITHOUT_CONTINUING');
ALTER TABLE "Lead" ALTER COLUMN "closingStatus" TYPE "ClosingStatus" USING ("closingStatus"::text::"ClosingStatus");
DROP TYPE "ClosingStatus_old";
