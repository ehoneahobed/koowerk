// Regex patterns for text processing
const HTML_TAG_REGEX = /<[^>]*>/g;
const WHITESPACE_REGEX = /\s+/;

/**
 * Calculate estimated reading time in minutes
 * Assumes average reading speed of 200 words per minute
 */
export function calculateReadingTime(content: string): number {
  // Remove HTML tags and get text content
  const textContent = content.replace(HTML_TAG_REGEX, "").trim();
  // Count words (split by whitespace)
  const wordCount = textContent
    .split(WHITESPACE_REGEX)
    .filter((word) => word.length > 0).length;
  // Calculate reading time (200 words per minute)
  const readingTime = Math.ceil(wordCount / 200);
  return Math.max(1, readingTime); // Minimum 1 minute
}

/**
 * Get word count from HTML content
 */
export function getWordCount(content: string): number {
  const textContent = content.replace(HTML_TAG_REGEX, "").trim();
  return textContent.split(WHITESPACE_REGEX).filter((word) => word.length > 0)
    .length;
}

/**
 * Extract headings from HTML content for table of contents
 */
export type Heading = {
  id: string;
  text: string;
  level: number;
};

export function extractHeadings(html: string): Heading[] {
  const headings: Heading[] = [];
  const headingRegex = /<h([1-6])[^>]*>(.*?)<\/h[1-6]>/gi;
  let match: RegExpExecArray | null = headingRegex.exec(html);

  while (match !== null) {
    const level = Number.parseInt(match[1], 10);
    const text = match[2].replace(HTML_TAG_REGEX, "").trim();
    match = headingRegex.exec(html);
    if (text) {
      const id = text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "");
      headings.push({ id, text, level });
    }
  }

  return headings;
}

/**
 * Generate a unique ID for a heading if it doesn't have one
 */
export function generateHeadingId(
  text: string,
  existingIds: Set<string>
): string {
  const baseId = text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  let id = baseId;
  let counter = 1;
  while (existingIds.has(id)) {
    id = `${baseId}-${counter}`;
    counter += 1;
  }

  existingIds.add(id);
  return id;
}
