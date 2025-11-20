-- AlterTable
ALTER TABLE "user" ADD COLUMN "currentStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "longestStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "lastActivityDate" TIMESTAMP(3),
ADD COLUMN "totalFocusMinutes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "totalCompletedSessions" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "badge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "earnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "badge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "userActivity" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "activityDate" TIMESTAMP(3) NOT NULL,
    "hasCheckin" BOOLEAN NOT NULL DEFAULT false,
    "hasSession" BOOLEAN NOT NULL DEFAULT false,
    "activityScore" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "userActivity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "badge_userId_idx" ON "badge"("userId");

-- CreateIndex
CREATE INDEX "badge_type_idx" ON "badge"("type");

-- CreateIndex
CREATE UNIQUE INDEX "userActivity_userId_activityDate_key" ON "userActivity"("userId", "activityDate");

-- CreateIndex
CREATE INDEX "userActivity_userId_activityDate_idx" ON "userActivity"("userId", "activityDate" DESC);

-- AddForeignKey
ALTER TABLE "badge" ADD CONSTRAINT "badge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "userActivity" ADD CONSTRAINT "userActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

