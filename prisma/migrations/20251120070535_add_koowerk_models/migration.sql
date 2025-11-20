-- AlterTable
ALTER TABLE "user" ADD COLUMN     "role" TEXT NOT NULL DEFAULT 'user',
ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'UTC';

-- CreateTable
CREATE TABLE "pod" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "maxMembers" INTEGER NOT NULL DEFAULT 6,
    "streamChannelId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "podMember" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "podId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'member',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "podMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checkin" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "podId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checkin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "focusSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "podId" TEXT,
    "duration" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "completed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "focusSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weeklySummary" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "weekStartDate" TIMESTAMP(3) NOT NULL,
    "summary" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "weeklySummary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "pod_streamChannelId_idx" ON "pod"("streamChannelId");

-- CreateIndex
CREATE INDEX "podMember_userId_idx" ON "podMember"("userId");

-- CreateIndex
CREATE INDEX "podMember_podId_idx" ON "podMember"("podId");

-- CreateIndex
CREATE UNIQUE INDEX "podMember_userId_podId_key" ON "podMember"("userId", "podId");

-- CreateIndex
CREATE INDEX "checkin_userId_createdAt_idx" ON "checkin"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "checkin_podId_createdAt_idx" ON "checkin"("podId", "createdAt");

-- CreateIndex
CREATE INDEX "checkin_userId_createdAt_desc_idx" ON "checkin"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "focusSession_userId_startedAt_idx" ON "focusSession"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "focusSession_podId_idx" ON "focusSession"("podId");

-- CreateIndex
CREATE INDEX "weeklySummary_userId_weekStartDate_idx" ON "weeklySummary"("userId", "weekStartDate" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "weeklySummary_userId_weekStartDate_key" ON "weeklySummary"("userId", "weekStartDate");

-- CreateIndex
CREATE INDEX "user_role_idx" ON "user"("role");

-- AddForeignKey
ALTER TABLE "podMember" ADD CONSTRAINT "podMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "podMember" ADD CONSTRAINT "podMember_podId_fkey" FOREIGN KEY ("podId") REFERENCES "pod"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkin" ADD CONSTRAINT "checkin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkin" ADD CONSTRAINT "checkin_podId_fkey" FOREIGN KEY ("podId") REFERENCES "pod"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusSession" ADD CONSTRAINT "focusSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusSession" ADD CONSTRAINT "focusSession_podId_fkey" FOREIGN KEY ("podId") REFERENCES "pod"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weeklySummary" ADD CONSTRAINT "weeklySummary_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
