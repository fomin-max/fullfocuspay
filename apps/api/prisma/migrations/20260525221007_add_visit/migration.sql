-- CreateTable
CREATE TABLE "Visit" (
    "id" TEXT NOT NULL,
    "from" TEXT NOT NULL,
    "club" TEXT NOT NULL,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Visit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Visit_createdAt_idx" ON "Visit"("createdAt");

-- CreateIndex
CREATE INDEX "Visit_from_idx" ON "Visit"("from");

-- CreateIndex
CREATE INDEX "Visit_club_idx" ON "Visit"("club");
