import { Card, CardDescription, CardHeader } from "@/components/ui/card";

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
        <h1 className="text-lg font-semibold leading-none tracking-tight">{title}</h1>
        <CardDescription className="text-xs uppercase tracking-wide">{phase}</CardDescription>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </Card>
  );
}
