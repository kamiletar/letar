CREATE TABLE "ScaleMeasurement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scale" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "series" TEXT NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "answeredCount" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ScaleMeasurement_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ScaleMeasurement_userId_scale_createdAt_idx" ON "ScaleMeasurement"("userId", "scale", "createdAt");

ALTER TABLE "ScaleMeasurement" ADD CONSTRAINT "ScaleMeasurement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
