import { NextResponse } from "next/server";
import { seedFlowTemplates } from "@/lib/koowerk/seed-templates";

/**
 * API endpoint to seed flow templates
 * Should be protected in production
 */
export async function POST(request: Request) {
  // Add auth check here in production
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.SEED_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await seedFlowTemplates();
    return NextResponse.json({
      success: true,
      message: "Templates seeded successfully",
    });
  } catch (error) {
    console.error("Error seeding templates:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
