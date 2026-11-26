-- One person can own two businesses: two leads may share a phone or email
-- after a warning (spec 7.5), so the contact index is no longer unique.

-- DropIndex
DROP INDEX "LeadContact_kind_normalized_key";

-- CreateIndex
CREATE INDEX "LeadContact_kind_normalized_idx" ON "LeadContact"("kind", "normalized");
