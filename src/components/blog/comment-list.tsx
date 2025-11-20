import { CommentItem } from "./comment-item";

type Comment = {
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
  replies?: Comment[];
};

type CommentListProps = {
  comments: Comment[];
};

export function CommentList({ comments }: CommentListProps) {
  if (comments.length === 0) {
    return (
      <div className="py-8 text-center">
        <p className="text-muted-foreground">
          No comments yet. Be the first to comment!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <h3 className="font-semibold text-xl">
          {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
        </h3>
        <div className="h-px flex-1 bg-border" />
      </div>
      <div className="space-y-4">
        {comments.map((comment) => (
          <CommentItem comment={comment} key={comment.id} />
        ))}
      </div>
    </div>
  );
}
