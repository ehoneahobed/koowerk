import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, formatDate } from "@/lib/utils";

type PostMetaProps = {
  author: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  publishedAt: Date | string;
  variant?: "default" | "light";
  className?: string;
};

export function PostMeta({
  author,
  publishedAt,
  variant = "default",
  className,
}: PostMetaProps) {
  const initials = author.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const isLight = variant === "light";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Avatar className={cn(isLight && "border-2 border-white/20")}>
        {author.image && <AvatarImage alt={author.name} src={author.image} />}
        <AvatarFallback className={cn(isLight && "bg-white/20 text-white")}>
          {initials}
        </AvatarFallback>
      </Avatar>
      <div className="flex flex-col">
        <span
          className={cn("font-medium text-sm", isLight ? "text-white" : "")}
        >
          {author.name}
        </span>
        <span
          className={cn(
            "text-xs",
            isLight ? "text-white/80" : "text-muted-foreground"
          )}
        >
          {formatDate(publishedAt)}
        </span>
      </div>
    </div>
  );
}
