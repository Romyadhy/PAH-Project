import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PagePlaceholder({
  title,
  phase,
  description,
}: {
  title: string;
  phase: string;
  description: string;
}) {
  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription className="text-xs uppercase tracking-wide">{phase}</CardDescription>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </Card>
  );
}
