import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/actions/get-session";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/flow-instances/[instanceId]/phase-progress
 * Gets the phase progress for a specific user and phase
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ instanceId: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { instanceId } = await params;
    const { searchParams } = new URL(request.url);
    const phaseId = searchParams.get("phaseId");
    const userId = searchParams.get("userId");

    if (!phaseId) {
      return NextResponse.json(
        { error: "phaseId is required" },
        { status: 400 }
      );
    }

    // Only allow users to check their own progress
    const targetUserId = userId || session.user.id;
    if (targetUserId !== session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const progress = await prisma.focusFlowPhaseProgress.findFirst({
      where: {
        instanceId,
        phaseId,
        userId: targetUserId,
      },
      select: {
        id: true,
        response: true,
        outcome: true,
        completed: true,
        startedAt: true,
      },
    });

    return NextResponse.json(progress || null);
  } catch (error) {
    console.error("Error fetching phase progress:", error);
    return NextResponse.json(
      { error: "Failed to fetch phase progress" },
      { status: 500 }
    );
  }
}
