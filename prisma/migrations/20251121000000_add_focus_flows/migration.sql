-- AlterTable: Update Pod with ritual stats and flow instance
ALTER TABLE "pod" ADD COLUMN IF NOT EXISTS "ritualCompletionCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "favoriteRitualPattern" TEXT,
ADD COLUMN IF NOT EXISTS "averageAttendance" DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS "productivityScore" DOUBLE PRECISION,
ADD COLUMN IF NOT EXISTS "currentStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "longestStreak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS "lastRitualDate" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "activeFlowInstanceId" TEXT;

-- CreateTable: FocusFlowTemplate
CREATE TABLE "focusFlowTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "icon" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "focusFlowTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable: FocusFlow
CREATE TABLE "focusFlow" (
    "id" TEXT NOT NULL,
    "podId" TEXT NOT NULL,
    "templateId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "focusFlow_pkey" PRIMARY KEY ("id")
);

-- CreateTable: FocusFlowPhase
CREATE TABLE "focusFlowPhase" (
    "id" TEXT NOT NULL,
    "flowId" TEXT,
    "templateId" TEXT,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "prompt" TEXT,
    "duration" INTEGER NOT NULL,
    "order" INTEGER NOT NULL,
    "musicUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "focusFlowPhase_pkey" PRIMARY KEY ("id")
);

-- CreateTable: FocusFlowInstance
CREATE TABLE "focusFlowInstance" (
    "id" TEXT NOT NULL,
    "flowId" TEXT NOT NULL,
    "podId" TEXT,
    "userId" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "currentPhaseIndex" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "focusFlowInstance_pkey" PRIMARY KEY ("id")
);

-- CreateTable: FocusFlowParticipant
CREATE TABLE "focusFlowParticipant" (
    "id" TEXT NOT NULL,
    "instanceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    "outcome" TEXT,

    CONSTRAINT "focusFlowParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable: FocusFlowPhaseProgress
CREATE TABLE "focusFlowPhaseProgress" (
    "id" TEXT NOT NULL,
    "instanceId" TEXT NOT NULL,
    "phaseId" TEXT NOT NULL,
    "userId" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "completed" BOOLEAN NOT NULL DEFAULT false,
    "response" TEXT,
    "outcome" TEXT,

    CONSTRAINT "focusFlowPhaseProgress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "focusFlowTemplate_name_key" ON "focusFlowTemplate"("name");

-- CreateIndex
CREATE INDEX "focusFlowTemplate_isSystem_idx" ON "focusFlowTemplate"("isSystem");

-- CreateIndex
CREATE INDEX "focusFlow_podId_idx" ON "focusFlow"("podId");

-- CreateIndex
CREATE INDEX "focusFlow_createdById_idx" ON "focusFlow"("createdById");

-- CreateIndex
CREATE INDEX "focusFlow_templateId_idx" ON "focusFlow"("templateId");

-- CreateIndex
CREATE INDEX "focusFlowPhase_flowId_idx" ON "focusFlowPhase"("flowId");

-- CreateIndex
CREATE INDEX "focusFlowPhase_templateId_idx" ON "focusFlowPhase"("templateId");

-- CreateIndex
CREATE INDEX "focusFlowPhase_flowId_order_idx" ON "focusFlowPhase"("flowId", "order");

-- CreateIndex
CREATE INDEX "focusFlowInstance_flowId_idx" ON "focusFlowInstance"("flowId");

-- CreateIndex
CREATE INDEX "focusFlowInstance_podId_idx" ON "focusFlowInstance"("podId");

-- CreateIndex
CREATE INDEX "focusFlowInstance_userId_idx" ON "focusFlowInstance"("userId");

-- CreateIndex
CREATE INDEX "focusFlowInstance_startedAt_idx" ON "focusFlowInstance"("startedAt");

-- CreateIndex
CREATE INDEX "focusFlowInstance_completed_idx" ON "focusFlowInstance"("completed");

-- CreateIndex
CREATE UNIQUE INDEX "focusFlowParticipant_instanceId_userId_key" ON "focusFlowParticipant"("instanceId", "userId");

-- CreateIndex
CREATE INDEX "focusFlowParticipant_instanceId_idx" ON "focusFlowParticipant"("instanceId");

-- CreateIndex
CREATE INDEX "focusFlowParticipant_userId_idx" ON "focusFlowParticipant"("userId");

-- CreateIndex
CREATE INDEX "focusFlowParticipant_joinedAt_idx" ON "focusFlowParticipant"("joinedAt");

-- CreateIndex
CREATE INDEX "focusFlowPhaseProgress_instanceId_idx" ON "focusFlowPhaseProgress"("instanceId");

-- CreateIndex
CREATE INDEX "focusFlowPhaseProgress_phaseId_idx" ON "focusFlowPhaseProgress"("phaseId");

-- CreateIndex
CREATE INDEX "focusFlowPhaseProgress_userId_idx" ON "focusFlowPhaseProgress"("userId");

-- CreateIndex
CREATE INDEX "focusFlowPhaseProgress_startedAt_idx" ON "focusFlowPhaseProgress"("startedAt");

-- CreateIndex
CREATE UNIQUE INDEX "pod_activeFlowInstanceId_key" ON "pod"("activeFlowInstanceId");

-- CreateIndex
CREATE INDEX "pod_activeFlowInstanceId_idx" ON "pod"("activeFlowInstanceId");

-- AddForeignKey
ALTER TABLE "focusFlow" ADD CONSTRAINT "focusFlow_podId_fkey" FOREIGN KEY ("podId") REFERENCES "pod"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlow" ADD CONSTRAINT "focusFlow_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlow" ADD CONSTRAINT "focusFlow_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "focusFlowTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowPhase" ADD CONSTRAINT "focusFlowPhase_flowId_fkey" FOREIGN KEY ("flowId") REFERENCES "focusFlow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowPhase" ADD CONSTRAINT "focusFlowPhase_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "focusFlowTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowInstance" ADD CONSTRAINT "focusFlowInstance_flowId_fkey" FOREIGN KEY ("flowId") REFERENCES "focusFlow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowInstance" ADD CONSTRAINT "focusFlowInstance_podId_fkey" FOREIGN KEY ("podId") REFERENCES "pod"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowInstance" ADD CONSTRAINT "focusFlowInstance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowParticipant" ADD CONSTRAINT "focusFlowParticipant_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "focusFlowInstance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowParticipant" ADD CONSTRAINT "focusFlowParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowPhaseProgress" ADD CONSTRAINT "focusFlowPhaseProgress_instanceId_fkey" FOREIGN KEY ("instanceId") REFERENCES "focusFlowInstance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowPhaseProgress" ADD CONSTRAINT "focusFlowPhaseProgress_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "focusFlowPhase"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "focusFlowPhaseProgress" ADD CONSTRAINT "focusFlowPhaseProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pod" ADD CONSTRAINT "pod_activeFlowInstanceId_fkey" FOREIGN KEY ("activeFlowInstanceId") REFERENCES "focusFlowInstance"("id") ON DELETE SET NULL ON UPDATE CASCADE;

