-- AlterTable
ALTER TABLE "checkin" ADD COLUMN IF NOT EXISTS "flowInstanceId" TEXT;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "checkin_flowInstanceId_createdAt_idx" ON "checkin"("flowInstanceId", "createdAt");

-- AddForeignKey
ALTER TABLE "checkin" ADD CONSTRAINT "checkin_flowInstanceId_fkey" FOREIGN KEY ("flowInstanceId") REFERENCES "focusFlowInstance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

