-- AlterTable
ALTER TABLE "pod" ADD COLUMN "todayRitualFocusTrack" TEXT,
ADD COLUMN "todayRitualPrompt" TEXT,
ADD COLUMN "todayRitualIntention" TEXT,
ADD COLUMN "todayRitualUpdatedAt" TIMESTAMP(3);

