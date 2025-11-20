import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth"; // Assuming auth is exported from here
import { createCheckoutSession } from "@/lib/stripe";

export async function POST(req: Request) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { priceId, returnUrl } = await req.json();

  if (!priceId) {
    return new NextResponse("Price ID is required", { status: 400 });
  }

  try {
    const checkoutSession = await createCheckoutSession({
      priceId,
      userId: session.user.id,
      email: session.user.email,
      returnUrl,
    });

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error: unknown) {
    console.error("Checkout error:", error);
    const message =
      error instanceof Error ? error.message : "An unknown error occurred";
    return new NextResponse(`Internal Error: ${message}`, {
      status: 500,
    });
  }
}
