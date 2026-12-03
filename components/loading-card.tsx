import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function LoadingCard({ title, message }: { title?: string; message: string }) {
  return (
    <Card>
      {title ? <CardHeader><CardTitle><h2>{title}</h2></CardTitle></CardHeader> : null}
      <CardContent>
        <p role="status" className="sr-only">{message}</p>
        <div aria-hidden="true" className="h-16 rounded-xl bg-muted motion-safe:animate-pulse" />
      </CardContent>
    </Card>
  );
}
