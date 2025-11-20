import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";

type SEOOptions = {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: "website" | "article";
  publishedTime?: string;
  authors?: string[];
  keywords?: string[];
};

/**
 * Generate SEO metadata for pages
 */
export function generateSEOMetadata(options: SEOOptions): Metadata {
  const {
    title,
    description,
    image,
    url,
    type = "website",
    publishedTime,
    authors,
    keywords,
  } = options;

  const metaTitle = title ? `${title} - ${siteConfig.name}` : siteConfig.name;
  const metaDescription = description || siteConfig.description;
  const metaImage = image || siteConfig.og;
  const metaUrl = url || siteConfig.url;

  const metadata: Metadata = {
    title: metaTitle,
    description: metaDescription,
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      images: [metaImage],
      url: metaUrl,
      type,
      siteName: siteConfig.name,
      ...(publishedTime && { publishedTime }),
      ...(authors && { authors }),
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDescription,
      images: [metaImage],
    },
    ...(keywords && { keywords: keywords.join(", ") }),
  };

  return metadata;
}

// Regex pattern for removing trailing slashes
const TRAILING_SLASH_REGEX = /\/$/;

/**
 * Generate canonical URL
 */
export function getCanonicalUrl(path: string): string {
  const baseUrl = siteConfig.url.replace(TRAILING_SLASH_REGEX, "");
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${cleanPath}`;
}
