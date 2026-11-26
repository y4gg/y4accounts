import { Activity, ArrowUpRight, CircleCheck, Users } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";

export function OverviewStats({ applicationCount }: { applicationCount: number | null }) {
  const metrics = [
    { label: "Total users", value: "2,840", detail: "+12.4% this month", icon: Users },
    { label: "Sign-ins", value: "18.6k", detail: "+8.2% this month", icon: Activity },
    {
      label: "Applications",
      value: applicationCount ?? "—",
      detail: applicationCount === null ? "Unavailable" : "All environments",
      icon: ArrowUpRight,
    },
    { label: "System uptime", value: "99.99%", detail: "All systems healthy", icon: CircleCheck },
  ];

  return (
    <section aria-label="Overview metrics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {metrics.map(({ label, value, detail, icon: Icon }) => (
        <Card key={label} className="gap-3 py-4 sm:py-5">
          <CardHeader className="flex items-center justify-between gap-2 px-3 min-[360px]:px-4 sm:px-5">
            <CardDescription className="text-xs font-medium text-foreground min-[360px]:text-sm">{label}</CardDescription>
            <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </CardHeader>
          <CardContent className="px-3 min-[360px]:px-4 sm:px-5">
            <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
          </CardContent>
        </Card>
      ))}
    </section>
  );
}
