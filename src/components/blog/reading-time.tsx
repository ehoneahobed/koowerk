import { calculateReadingTime, getWordCount } from "@/lib/blog-utils";

type ReadingTimeProps = {
  content: string;
  className?: string;
};

export function ReadingTime({ content, className }: ReadingTimeProps) {
  const readingTime = calculateReadingTime(content);
  const wordCount = getWordCount(content);

  return (
    <div className={className}>
      <span className="text-sm">
        {readingTime} min read
        {wordCount > 0 && (
          <span className="ml-2">• {wordCount.toLocaleString()} words</span>
        )}
      </span>
    </div>
  );
}
