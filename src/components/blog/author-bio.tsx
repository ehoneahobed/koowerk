import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type AuthorBioProps = {
  author: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
  className?: string;
};

export function AuthorBio({ author, className }: AuthorBioProps) {
  const initials = author.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Card className={cn("hover-lift p-6", className)}>
      <div className="flex items-start gap-4">
        <Avatar className="h-16 w-16 border-2 border-border">
          {author.image && <AvatarImage alt={author.name} src={author.image} />}
          <AvatarFallback className="bg-primary/10 font-semibold text-lg text-primary">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h3 className="font-semibold text-lg tracking-tight">
            About {author.name}
          </h3>
          <p className="mt-2 text-muted-foreground text-sm leading-relaxed">
            Author and content creator. Sharing insights and knowledge through
            writing.
          </p>
        </div>
      </div>
    </Card>
  );
}
