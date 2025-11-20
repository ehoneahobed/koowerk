import { NextResponse } from "next/server";
import { getSession } from "@/actions/get-session";
import { getActiveSessionParticipants } from "@/actions/koowerk/sessions";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ podId: string }> }
) {
  try {
    const session = await getSession();
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { podId } = await params;
    const participantIds = await getActiveSessionParticipants(podId);
    return NextResponse.json({ participantIds });
  } catch (error) {
    console.error("Error fetching active session participants:", error);
    return NextResponse.json(
      { error: "Failed to fetch active session participants" },
      { status: 500 }
    );
  }
}
