import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/actions/get-session";
import { streamChatProvider } from "@/lib/stream";

/**
 * API route to get Stream Chat token for a user
 */
export async function GET(_request: NextRequest) {
  try {
    const session = await getSession();

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const token = await streamChatProvider.getChannelToken({
      userId: session.user.id,
      userName: session.user.name || undefined,
      userImage: session.user.image || undefined,
    });

    return NextResponse.json({ token });
  } catch (error) {
    console.error("Error getting Stream token:", error);
    return NextResponse.json({ error: "Failed to get token" }, { status: 500 });
  }
}
