-- Delete existing check-ins since they won't have associated sessions
-- This is safe for development as we're restructuring the feature
DELETE FROM "checkin";

-- AlterTable: Add focusSessionId to Checkin (required)
-- Safe to add as NOT NULL since we deleted all existing rows
ALTER TABLE "checkin" ADD COLUMN IF NOT EXISTS "focusSessionId" TEXT NOT NULL;

-- AlterTable: Add sharing fields to FocusSession
ALTER TABLE "focusSession" ADD COLUMN IF NOT EXISTS "sharedAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "sharePlatform" TEXT;

-- CreateTable: ChatMessage
CREATE TABLE "chatMessage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "podId" TEXT NOT NULL,
    "focusSessionId" TEXT,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chatMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "checkin_focusSessionId_createdAt_idx" ON "checkin"("focusSessionId", "createdAt");

-- CreateIndex
CREATE INDEX "chatMessage_podId_createdAt_idx" ON "chatMessage"("podId", "createdAt");

-- CreateIndex
CREATE INDEX "chatMessage_focusSessionId_createdAt_idx" ON "chatMessage"("focusSessionId", "createdAt");

-- CreateIndex
CREATE INDEX "chatMessage_userId_createdAt_idx" ON "chatMessage"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "checkin" ADD CONSTRAINT "checkin_focusSessionId_fkey" FOREIGN KEY ("focusSessionId") REFERENCES "focusSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chatMessage" ADD CONSTRAINT "chatMessage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chatMessage" ADD CONSTRAINT "chatMessage_podId_fkey" FOREIGN KEY ("podId") REFERENCES "pod"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chatMessage" ADD CONSTRAINT "chatMessage_focusSessionId_fkey" FOREIGN KEY ("focusSessionId") REFERENCES "focusSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
