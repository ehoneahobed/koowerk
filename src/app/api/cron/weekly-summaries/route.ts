import { type NextRequest, NextResponse } from "next/server";
import { generateUserWeeklySummary } from "@/actions/koowerk/summaries";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

/**
 * Cron endpoint for generating weekly summaries
 * Should be called every Sunday at midnight (configured in Vercel cron or external service)
 * Protected with CRON_SECRET
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex summary generation logic required
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    const authHeader = request.headers.get("authorization");
    const cronSecret = env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get all users
    const users = await prisma.user.findMany({
      select: {
        id: true,
        timezone: true,
      },
    });

    const results: Array<{
      userId: string;
      status: "success" | "error" | "skipped";
      summary?: string;
      reason?: string;
      error?: string;
    }> = [];

    for (const user of users) {
      try {
        const userTimezone = user.timezone || "UTC";
        const now = new Date();

        // Calculate Sunday midnight in user's timezone
        const localDate = new Date(
          now.toLocaleString("en-US", { timeZone: userTimezone })
        );

        // Get the day of week (0 = Sunday, 6 = Saturday)
        const dayOfWeek = localDate.getDay();

        // If it's Sunday and we're past midnight, generate summary for last week
        // Otherwise, skip (not the right time for this user)
        if (dayOfWeek !== 0 || localDate.getHours() > 1) {
          continue; // Skip if not Sunday or too late
        }

        // Calculate start of last week (previous Sunday)
        const weekStart = new Date(localDate);
        weekStart.setDate(weekStart.getDate() - 7);
        weekStart.setHours(0, 0, 0, 0);

        // Check if summary already exists
        const existing = await prisma.weeklySummary.findUnique({
          where: {
            userId_weekStartDate: {
              userId: user.id,
              weekStartDate: weekStart,
            },
          },
        });

        if (existing) {
          results.push({
            userId: user.id,
            status: "skipped",
            reason: "Summary already exists",
          });
          continue;
        }

        // Generate summary
        const result = await generateUserWeeklySummary(user.id, weekStart);

        results.push({
          userId: user.id,
          status: result.success ? "success" : "error",
          error: result.success ? undefined : result.error,
        });
      } catch (error) {
        console.error(`Error generating summary for user ${user.id}:`, error);
        results.push({
          userId: user.id,
          status: "error",
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    return NextResponse.json({
      success: true,
      processed: results.length,
      results,
    });
  } catch (error) {
    console.error("Error in weekly summaries cron:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
