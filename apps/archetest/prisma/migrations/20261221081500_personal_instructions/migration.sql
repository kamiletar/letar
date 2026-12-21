-- AlterTable
ALTER TABLE "TogetherRoom" ADD COLUMN     "guestLabels" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "hostLabels" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "InstructionRevision" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "signature" TEXT NOT NULL,
    "decisions" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InstructionRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InstructionPublication" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "host" BOOLEAN NOT NULL,
    "revisionId" TEXT NOT NULL,
    "lines" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "InstructionPublication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "InstructionRevision_ownerId_locale_audience_source_createdA_idx" ON "InstructionRevision"("ownerId", "locale", "audience", "source", "createdAt");

-- CreateIndex
CREATE INDEX "InstructionPublication_revisionId_idx" ON "InstructionPublication"("revisionId");

-- CreateIndex
CREATE UNIQUE INDEX "InstructionPublication_roomId_host_key" ON "InstructionPublication"("roomId", "host");

-- AddForeignKey
ALTER TABLE "InstructionRevision" ADD CONSTRAINT "InstructionRevision_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstructionPublication" ADD CONSTRAINT "InstructionPublication_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "TogetherRoom"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InstructionPublication" ADD CONSTRAINT "InstructionPublication_revisionId_fkey" FOREIGN KEY ("revisionId") REFERENCES "InstructionRevision"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- AlterTable
ALTER TABLE "TogetherRoom" ADD COLUMN     "instructionPlan" TEXT;
