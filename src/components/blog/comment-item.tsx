import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, formatDate } from "@/lib/utils";

type CommentWithReplies = {
  id: string;
  content: string;
  authorName: string;
  author: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  } | null;
  createdAt: Date;
  replies?: CommentWithReplies[];
};

type CommentItemProps = {
  comment: CommentWithReplies;
  level?: number;
};

export function CommentItem({ comment, level = 0 }: CommentItemProps) {
  const author = comment.author ?? {
    id: "",
    name: comment.authorName,
    email: "",
    image: null,
  };

  const initials = author.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const isNested = level > 0;

  return (
    <div
      className={cn(
        "space-y-3 rounded-lg border bg-card p-4 transition-colors hover:bg-muted/50",
        isNested && "ml-8 border-primary/20 border-l-2 bg-muted/30"
      )}
    >
      <div className="flex gap-3">
        <Avatar className="h-10 w-10">
          {author.image && <AvatarImage alt={author.name} src={author.image} />}
          <AvatarFallback className="text-sm">{initials}</AvatarFallback>
        </Avatar>
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm">{author.name}</span>
            <span className="text-muted-foreground text-xs">
              {formatDate(comment.createdAt)}
            </span>
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            {comment.content}
          </p>
        </div>
      </div>
      {comment.replies && comment.replies.length > 0 && (
        <div className="mt-4 space-y-3 pl-4">
          {comment.replies.map((reply) => (
            <CommentItem comment={reply} key={reply.id} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
