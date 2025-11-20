-- Add session-specific settings columns if they don't exist
DO $$ 
BEGIN
    -- Add focusMusicUrl if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSession' AND column_name = 'focusMusicUrl') THEN
        ALTER TABLE "focusSession" ADD COLUMN "focusMusicUrl" TEXT;
    END IF;

    -- Add ritualFocusTrack if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSession' AND column_name = 'ritualFocusTrack') THEN
        ALTER TABLE "focusSession" ADD COLUMN "ritualFocusTrack" TEXT;
    END IF;

    -- Add ritualPrompt if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSession' AND column_name = 'ritualPrompt') THEN
        ALTER TABLE "focusSession" ADD COLUMN "ritualPrompt" TEXT;
    END IF;

    -- Add ritualIntention if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSession' AND column_name = 'ritualIntention') THEN
        ALTER TABLE "focusSession" ADD COLUMN "ritualIntention" TEXT;
    END IF;

    -- Add totalParticipants if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSession' AND column_name = 'totalParticipants') THEN
        ALTER TABLE "focusSession" ADD COLUMN "totalParticipants" INTEGER;
    END IF;

    -- Add averageParticipationDuration if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSession' AND column_name = 'averageParticipationDuration') THEN
        ALTER TABLE "focusSession" ADD COLUMN "averageParticipationDuration" DOUBLE PRECISION;
    END IF;
END $$;

-- Add enhanced tracking columns to FocusSessionParticipant if they don't exist
DO $$ 
BEGIN
    -- Add isActive if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSessionParticipant' AND column_name = 'isActive') THEN
        ALTER TABLE "focusSessionParticipant" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT false;
    END IF;

    -- Add phasesCompleted if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSessionParticipant' AND column_name = 'phasesCompleted') THEN
        ALTER TABLE "focusSessionParticipant" ADD COLUMN "phasesCompleted" INTEGER NOT NULL DEFAULT 0;
    END IF;

    -- Add lastActivityAt if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'focusSessionParticipant' AND column_name = 'lastActivityAt') THEN
        ALTER TABLE "focusSessionParticipant" ADD COLUMN "lastActivityAt" TIMESTAMP(3);
    END IF;
END $$;

-- Create SessionHistory table if it doesn't exist
CREATE TABLE IF NOT EXISTS "sessionHistory" (
    "id" TEXT NOT NULL,
    "podId" TEXT,
    "sessionDate" TIMESTAMP(3) NOT NULL,
    "sessionCount" INTEGER NOT NULL DEFAULT 0,
    "totalParticipants" INTEGER NOT NULL DEFAULT 0,
    "averageDuration" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "period" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessionHistory_pkey" PRIMARY KEY ("id")
);

-- Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS "sessionHistory_podId_sessionDate_idx" ON "sessionHistory"("podId", "sessionDate");
CREATE INDEX IF NOT EXISTS "sessionHistory_period_sessionDate_idx" ON "sessionHistory"("period", "sessionDate");

-- Add foreign key if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'sessionHistory_podId_fkey'
    ) THEN
        ALTER TABLE "sessionHistory" ADD CONSTRAINT "sessionHistory_podId_fkey" 
        FOREIGN KEY ("podId") REFERENCES "pod"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

