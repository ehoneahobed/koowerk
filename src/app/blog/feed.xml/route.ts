import { NextResponse } from "next/server";
import { generateRSSFeed } from "@/actions/blog/rss";
import { siteConfig } from "@/lib/config";

export async function GET() {
  const rssFeed = await generateRSSFeed(siteConfig.url);

  return new NextResponse(rssFeed, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
