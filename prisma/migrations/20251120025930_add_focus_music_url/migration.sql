-- AlterTable
ALTER TABLE "pod" ADD COLUMN "focusMusicUrl" TEXT;

-- AlterTable: Add unique constraint to activeFocusSessionId for one-to-one relation
-- First, drop the existing index if it exists
DROP INDEX IF EXISTS "pod_activeFocusSessionId_idx";

-- Add unique constraint
CREATE UNIQUE INDEX "pod_activeFocusSessionId_key" ON "pod"("activeFocusSessionId");

