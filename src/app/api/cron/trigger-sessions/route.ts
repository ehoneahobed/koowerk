import { NextResponse } from "next/server";
import { startFlowInstance } from "@/actions/koowerk/flow-instances";
import { startSharedSession } from "@/actions/koowerk/sessions";
import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";

/**
 * Cron job to trigger scheduled sessions
 * This should be called every minute by a cron service (e.g., Vercel Cron, GitHub Actions, etc.)
 *
 * To set up with Vercel Cron, add to vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/trigger-sessions",
 *     "schedule": "* * * * *" // Every minute
 *   }]
 * }
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex cron job logic with multiple conditions
export async function GET(request: Request) {
  try {
    // Verify cron secret (optional but recommended)
    const authHeader = request.headers.get("authorization");
    if (
      process.env.CRON_SECRET &&
      authHeader !== `Bearer ${process.env.CRON_SECRET}`
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const triggerWindow = new Date(now.getTime() + 60 * 1000); // Check sessions starting in the next minute

    // Find scheduled sessions that should start now
    const scheduledSessions = await prisma.scheduledSession.findMany({
      where: {
        isActive: true,
        scheduledStartAt: {
          gte: now,
          lte: triggerWindow,
        },
        recurrencePattern: { equals: Prisma.JsonNull }, // Only trigger one-time sessions
      },
      include: {
        pod: {
          include: {
            members: {
              where: {
                userId: {
                  // Only trigger if the creator is still a member
                },
              },
            },
          },
        },
        flow: {
          include: {
            phases: {
              orderBy: { order: "asc" },
            },
          },
        },
        creator: true,
      },
    });

    const triggeredSessions: Array<{
      id: string;
      type: string;
      instanceId?: string;
      sessionId?: string;
      recurring?: boolean;
    }> = [];

    for (const scheduled of scheduledSessions) {
      try {
        // Type assertion for included relations
        const scheduledWithRelations = scheduled as typeof scheduled & {
          pod: {
            members: Array<{ userId: string }>;
            activeFocusSessionId: string | null;
            activeFlowInstanceId: string | null;
          };
          flow: { id: string; phases: Array<{ id: string }> } | null;
        };

        // Check if creator is still a member
        const creatorMember = scheduledWithRelations.pod.members.find(
          (m: { userId: string }) => m.userId === scheduled.createdById
        );
        if (!creatorMember) {
          console.log(
            `Skipping scheduled session ${scheduled.id}: creator is no longer a member`
          );
          continue;
        }

        // Check if pod already has an active session/flow
        if (
          scheduledWithRelations.pod.activeFocusSessionId ||
          scheduledWithRelations.pod.activeFlowInstanceId
        ) {
          console.log(
            `Skipping scheduled session ${scheduled.id}: pod already has active session`
          );
          // Deactivate this scheduled session since it couldn't start
          await prisma.scheduledSession.update({
            where: { id: scheduled.id },
            data: { isActive: false },
          });
          continue;
        }

        // Trigger the session
        if (scheduled.flowId && scheduledWithRelations.flow) {
          // Start flow instance
          const result = await startFlowInstance({
            flowId: scheduled.flowId,
            podId: scheduled.podId,
          });

          if (result.success) {
            await prisma.scheduledSession.update({
              where: { id: scheduled.id },
              data: {
                lastTriggeredAt: now,
                isActive: false, // Deactivate one-time scheduled sessions after triggering
              },
            });
            triggeredSessions.push({
              id: scheduled.id,
              type: "flow",
              instanceId: result.data.id,
            });
          }
        } else {
          // Start regular session
          const result = await startSharedSession({
            duration: String(scheduled.duration),
            podId: scheduled.podId,
            isShared: true,
          });

          if (result.success) {
            await prisma.scheduledSession.update({
              where: { id: scheduled.id },
              data: {
                lastTriggeredAt: now,
                isActive: false, // Deactivate one-time scheduled sessions after triggering
              },
            });
            triggeredSessions.push({
              id: scheduled.id,
              type: "session",
              sessionId: result.data.id,
            });
          }
        }
      } catch (error) {
        console.error(
          `Error triggering scheduled session ${scheduled.id}:`,
          error
        );
        // Continue with other sessions even if one fails
      }
    }

    // Also check for recurring sessions that should trigger today
    const recurringSessions = await prisma.scheduledSession.findMany({
      where: {
        isActive: true,
        recurrencePattern: { not: Prisma.JsonNull },
      },
      include: {
        pod: {
          include: {
            members: true,
          },
        },
        flow: {
          include: {
            phases: {
              orderBy: { order: "asc" },
            },
          },
        },
        creator: true,
      },
    });

    for (const recurring of recurringSessions) {
      try {
        const pattern = recurring.recurrencePattern as {
          type: "daily" | "weekly" | "monthly";
          daysOfWeek?: number[];
          interval?: number;
          endDate?: string;
        };

        // Check if this recurring session should trigger today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const scheduledTime = new Date(recurring.scheduledStartAt);
        scheduledTime.setHours(0, 0, 0, 0);

        let shouldTrigger = false;

        if (pattern.type === "daily") {
          // Check if it's time for the next occurrence
          const lastTriggered = recurring.lastTriggeredAt
            ? new Date(recurring.lastTriggeredAt)
            : scheduledTime;
          lastTriggered.setHours(0, 0, 0, 0);

          const daysSinceLastTrigger = Math.floor(
            (today.getTime() - lastTriggered.getTime()) / (24 * 60 * 60 * 1000)
          );

          if (daysSinceLastTrigger >= (pattern.interval ?? 1)) {
            shouldTrigger = true;
          }
        } else if (pattern.type === "weekly") {
          const dayOfWeek = today.getDay();
          if (pattern.daysOfWeek?.includes(dayOfWeek)) {
            const lastTriggered = recurring.lastTriggeredAt
              ? new Date(recurring.lastTriggeredAt)
              : scheduledTime;
            lastTriggered.setHours(0, 0, 0, 0);

            const daysSinceLastTrigger = Math.floor(
              (today.getTime() - lastTriggered.getTime()) /
                (24 * 60 * 60 * 1000)
            );

            if (daysSinceLastTrigger >= (pattern.interval ?? 1) * 7) {
              shouldTrigger = true;
            }
          }
        } else if (pattern.type === "monthly") {
          // Trigger on the same day of month, considering interval
          const lastTriggered = recurring.lastTriggeredAt
            ? new Date(recurring.lastTriggeredAt)
            : scheduledTime;
          lastTriggered.setHours(0, 0, 0, 0);

          const monthsSinceLastTrigger = Math.floor(
            (today.getTime() - lastTriggered.getTime()) /
              (30 * 24 * 60 * 60 * 1000)
          );

          if (monthsSinceLastTrigger >= (pattern.interval ?? 1)) {
            shouldTrigger = true;
          }
        }

        // Check if within end date
        if (pattern.endDate && today > new Date(pattern.endDate)) {
          shouldTrigger = false;
        }

        // Type assertion for included relations
        const recurringWithRelations = recurring as typeof recurring & {
          pod: {
            members: Array<{ userId: string }>;
            activeFocusSessionId: string | null;
            activeFlowInstanceId: string | null;
          };
          flow: { id: string; phases: Array<{ id: string }> } | null;
        };

        // Check if pod already has an active session
        if (
          shouldTrigger &&
          !recurringWithRelations.pod.activeFocusSessionId &&
          !recurringWithRelations.pod.activeFlowInstanceId
        ) {
          // Check if creator is still a member
          const creatorMember = recurringWithRelations.pod.members.find(
            (m: { userId: string }) => m.userId === recurring.createdById
          );
          if (!creatorMember) {
            continue;
          }

          // Trigger the recurring session
          if (recurring.flowId && recurringWithRelations.flow) {
            const result = await startFlowInstance({
              flowId: recurring.flowId,
              podId: recurring.podId,
            });

            if (result.success) {
              await prisma.scheduledSession.update({
                where: { id: recurring.id },
                data: {
                  lastTriggeredAt: now,
                  recurrencePattern:
                    recurring.recurrencePattern === null
                      ? Prisma.JsonNull
                      : (recurring.recurrencePattern as Prisma.InputJsonValue),
                },
              });
              triggeredSessions.push({
                id: recurring.id,
                type: "flow",
                instanceId: result.data.id,
                recurring: true,
              });
            }
          } else {
            const result = await startSharedSession({
              duration: String(recurring.duration),
              podId: recurring.podId,
              isShared: true,
            });

            if (result.success) {
              await prisma.scheduledSession.update({
                where: { id: recurring.id },
                data: {
                  lastTriggeredAt: now,
                  recurrencePattern:
                    recurring.recurrencePattern === null
                      ? Prisma.JsonNull
                      : (recurring.recurrencePattern as Prisma.InputJsonValue),
                },
              });
              triggeredSessions.push({
                id: recurring.id,
                type: "session",
                sessionId: result.data.id,
                recurring: true,
              });
            }
          }
        }
      } catch (error) {
        console.error(
          `Error triggering recurring session ${recurring.id}:`,
          error
        );
      }
    }

    return NextResponse.json({
      success: true,
      triggered: triggeredSessions.length,
      sessions: triggeredSessions,
    });
  } catch (error) {
    console.error("Error in trigger-sessions cron job:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
