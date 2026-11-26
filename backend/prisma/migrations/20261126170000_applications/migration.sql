-- Incoming applications from EXPA (spec §11).
-- CreateTable
CREATE TABLE "Application" (
    "id" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "product" "Product" NOT NULL,
    "personId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "homeLc" TEXT,
    "homeMc" TEXT,
    "homeMcCountry" TEXT,
    "nationality" TEXT,
    "opportunityId" TEXT,
    "opportunityTitle" TEXT,
    "organisation" TEXT,
    "backgrounds" TEXT[],
    "status" TEXT NOT NULL,
    "appliedAt" TIMESTAMP(3) NOT NULL,
    "dateApproved" TIMESTAMP(3),
    "dateRealized" TIMESTAMP(3),
    "experienceStartDate" TIMESTAMP(3),
    "experienceEndDate" TIMESTAMP(3),
    "expaUpdatedAt" TIMESTAMP(3),
    "assignedMemberId" TEXT,
    "assignedAt" TIMESTAMP(3),
    "notifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApplicationComment" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApplicationComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Application_departmentId_appliedAt_idx" ON "Application"("departmentId", "appliedAt");

-- CreateIndex
CREATE INDEX "Application_departmentId_status_idx" ON "Application"("departmentId", "status");

-- CreateIndex
CREATE INDEX "Application_expaUpdatedAt_idx" ON "Application"("expaUpdatedAt");

-- CreateIndex
CREATE INDEX "ApplicationComment_applicationId_createdAt_idx" ON "ApplicationComment"("applicationId", "createdAt");

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Application" ADD CONSTRAINT "Application_assignedMemberId_fkey" FOREIGN KEY ("assignedMemberId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationComment" ADD CONSTRAINT "ApplicationComment_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApplicationComment" ADD CONSTRAINT "ApplicationComment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

