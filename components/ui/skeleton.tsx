import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className: string }) {
  return <span aria-hidden="true" className={cn("skeleton block max-w-full shrink-0 rounded-full", className)} />;
}

export function LoadingStatus({ children }: { children: string }) {
  return <span role="status" className="sr-only">{children}</span>;
}
