"use server";

import { prisma } from "@/lib/prisma";

/**
 * Generate RSS feed XML for published posts
 */
export async function generateRSSFeed(baseUrl = "http://localhost:3000") {
  try {
    const posts = await prisma.post.findMany({
      where: {
        status: "published",
      },
      include: {
        author: {
          select: {
            name: true,
            email: true,
          },
        },
        categories: {
          include: {
            category: true,
          },
        },
      },
      orderBy: { publishedAt: "desc" },
      take: 20, // Limit to 20 most recent posts
    });

    const rssItems = posts
      .map((post) => {
        const postUrl = `${baseUrl}/blog/${post.slug}`;
        const pubDate = post.publishedAt
          ? new Date(post.publishedAt).toUTCString()
          : new Date(post.createdAt).toUTCString();

        // Clean HTML content for RSS (remove or escape HTML tags)
        const description =
          post.excerpt ||
          post.content.substring(0, 200).replace(/<[^>]*>/g, "");

        const categories = post.categories
          .map((pc) => pc.category.name)
          .join(", ");

        return `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${postUrl}</link>
      <guid isPermaLink="true">${postUrl}</guid>
      <description><![CDATA[${description}]]></description>
      <author>${post.author.email} (${post.author.name})</author>
      <pubDate>${pubDate}</pubDate>
      ${categories ? `<category>${categories}</category>` : ""}
    </item>`;
      })
      .join("\n");

    const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Blog Feed</title>
    <link>${baseUrl}/blog</link>
    <description>Latest blog posts</description>
    <language>en-us</language>
    <atom:link href="${baseUrl}/blog/feed.xml" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${rssItems}
  </channel>
</rss>`;

    return rssXml;
  } catch (error) {
    console.error("Error generating RSS feed:", error);
    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Blog Feed</title>
    <description>Error loading feed</description>
  </channel>
</rss>`;
  }
}
