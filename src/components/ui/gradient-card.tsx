import { cn } from "@/lib/utils";
import { Card, CardContent } from "./card";

type GradientCardProps = {
  children: React.ReactNode;
  gradientClass?: string;
  className?: string;
  contentClassName?: string;
};

export function GradientCard({
  children,
  gradientClass = "gradient-primary-secondary",
  className,
  contentClassName,
}: GradientCardProps) {
  return (
    <Card
      className={cn(
        "hover-lift overflow-hidden border-0 text-white shadow-medium hover:shadow-strong",
        gradientClass,
        className
      )}
    >
      <CardContent className={cn("p-6", contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
}
