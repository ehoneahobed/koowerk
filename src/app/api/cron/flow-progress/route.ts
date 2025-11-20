import { NextResponse } from "next/server";
import { progressActiveFlowInstances } from "@/lib/koowerk/flow-engine";

/**
 * Cron endpoint to automatically progress flow phases
 * Should be called every minute via a cron service (Vercel Cron, etc.)
 */
export async function GET(request: Request) {
  // Verify this is a cron request (add your own auth logic)
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const results = await progressActiveFlowInstances();

    return NextResponse.json({
      success: true,
      processed: results.length,
      results,
    });
  } catch (error) {
    console.error("Error progressing flow instances:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
