-- CreateTable
CREATE TABLE "TogetherRoom" (
    "id" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "guestId" TEXT,
    "inviteHash" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "state" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TogetherRoom_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TogetherRoom_inviteHash_key" ON "TogetherRoom"("inviteHash");

-- CreateIndex
CREATE INDEX "TogetherRoom_hostId_idx" ON "TogetherRoom"("hostId");

-- CreateIndex
CREATE INDEX "TogetherRoom_guestId_idx" ON "TogetherRoom"("guestId");

-- CreateIndex
CREATE INDEX "TogetherRoom_expiresAt_idx" ON "TogetherRoom"("expiresAt");

-- AddForeignKey
ALTER TABLE "TogetherRoom" ADD CONSTRAINT "TogetherRoom_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TogetherRoom" ADD CONSTRAINT "TogetherRoom_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
