CREATE TABLE "ResultsToken" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "secretHash" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "rateWindow" TIMESTAMP(3),
    "rateCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ResultsToken_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ResultsToken_secretHash_key" ON "ResultsToken"("secretHash");
CREATE INDEX "ResultsToken_userId_idx" ON "ResultsToken"("userId");

ALTER TABLE "ResultsToken" ADD CONSTRAINT "ResultsToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
