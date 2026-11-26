-- CreateEnum
CREATE TYPE "Product" AS ENUM ('GV', 'GTA', 'GTE');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('STRANGER', 'CONTACTED', 'INTERESTED', 'SIGNED', 'REJECTED', 'NEXT_SALES_PEAK');

-- CreateEnum
CREATE TYPE "LeadField" AS ENUM ('COMPANY', 'STARTUP', 'TRAINING_CENTER', 'STORE', 'AGENCY', 'PRIVATE_UNIVERSITY', 'NGO', 'GYM', 'PUBLIC_ORG', 'ART_CLUB', 'SCHOOL', 'CULTURAL_CENTER');

-- CreateEnum
CREATE TYPE "ImportantNote" AS ENUM ('RESPONSIBLE_NOT_THERE', 'UNSURE_NEEDS_ANOTHER_MEETING', 'WRONG_NUMBER', 'NO_BUDGET', 'DID_NOT_PICK_UP', 'NOT_INTERESTED');

-- CreateEnum
CREATE TYPE "ClosingStatus" AS ENUM ('CLOSED_WON', 'CLOSED_LOST', 'CLOSING_WITHOUT_CONTINUING', 'FORM_SENT', 'FORM_FILLED');

-- CreateEnum
CREATE TYPE "ContactKind" AS ENUM ('PHONE', 'EMAIL');

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    "field" "LeadField" NOT NULL,
    "product" "Product" NOT NULL,
    "address" TEXT,
    "validated" BOOLEAN NOT NULL DEFAULT false,
    "validatedAt" TIMESTAMP(3),
    "validatedById" TEXT,
    "status" "LeadStatus" NOT NULL DEFAULT 'STRANGER',
    "firstContactAt" TIMESTAMP(3),
    "coldCall" BOOLEAN NOT NULL DEFAULT false,
    "coldEmail" BOOLEAN NOT NULL DEFAULT false,
    "linkedin" BOOLEAN NOT NULL DEFAULT false,
    "meetingDates" TIMESTAMP(3)[],
    "meetingsOutput" TEXT,
    "importantNote" "ImportantNote",
    "notes" TEXT,
    "closingStatus" "ClosingStatus",
    "closingDate" TIMESTAMP(3),
    "openings" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadContact" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "kind" "ContactKind" NOT NULL,
    "value" TEXT NOT NULL,
    "normalized" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "LeadContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadComment" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Lead_ownerId_createdAt_idx" ON "Lead"("ownerId", "createdAt");

-- CreateIndex
CREATE INDEX "Lead_departmentId_createdAt_idx" ON "Lead"("departmentId", "createdAt");

-- CreateIndex
CREATE INDEX "Lead_departmentId_validated_idx" ON "Lead"("departmentId", "validated");

-- CreateIndex
CREATE INDEX "Lead_nameKey_idx" ON "Lead"("nameKey");

-- CreateIndex
CREATE INDEX "LeadContact_leadId_idx" ON "LeadContact"("leadId");

-- CreateIndex
CREATE UNIQUE INDEX "LeadContact_kind_normalized_key" ON "LeadContact"("kind", "normalized");

-- CreateIndex
CREATE INDEX "LeadComment_leadId_createdAt_idx" ON "LeadComment"("leadId", "createdAt");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_validatedById_fkey" FOREIGN KEY ("validatedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadContact" ADD CONSTRAINT "LeadContact_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadComment" ADD CONSTRAINT "LeadComment_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadComment" ADD CONSTRAINT "LeadComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- ─── Similar-name warnings (spec §7.5) ──────────────────────────────────────
--
-- A name never blocks a lead; it only warns, when it is identical or close to
-- an existing customer's. "Close" is trigram similarity, which needs this
-- extension, and the GIN index keeps the lookup an index scan rather than a
-- comparison against every lead in the app.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX "Lead_nameKey_trgm_idx" ON "Lead" USING GIN ("nameKey" gin_trgm_ops);
