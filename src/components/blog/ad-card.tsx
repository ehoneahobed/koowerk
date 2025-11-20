import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

type AdCardProps = {
  title?: string;
  description?: string;
  buttonText?: string;
  className?: string;
};

export function AdCard({
  title = "Want To Travel Sikkim By Car?",
  description = "Experience the beauty of Sikkim with our guided car tours. Book now and get 20% off!",
  buttonText = "Visit Us",
  className,
}: AdCardProps) {
  return (
    <Card
      className={`hover-lift border-0 bg-gradient-to-br from-primary to-secondary text-primary-foreground shadow-medium ${className || ""}`}
    >
      <CardContent className="space-y-4 p-6">
        <h3 className="font-bold text-xl tracking-tight">{title}</h3>
        <p className="text-primary-foreground/90 text-sm leading-relaxed">
          {description}
        </p>
        <Button
          className="w-full border-0 bg-background/20 text-primary-foreground hover:bg-background/30"
          variant="secondary"
        >
          {buttonText}
        </Button>
      </CardContent>
    </Card>
  );
}
