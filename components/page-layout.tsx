import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { pageWidthClassName } from "@/lib/page-width";
import { cn } from "@/lib/utils";

export function PageMain({ children }: { children: ReactNode }) {
  return (
    <main className={cn(pageWidthClassName, "@container/page flex min-w-0 flex-col gap-8 py-8 md:py-12")}>
      {children}
    </main>
  );
}

export function PageHeading({ title, back, action, children }: {
  title: string;
  back?: { href: string; label: string };
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="grid gap-2">
      {back ? (
        <Link href={back.href} className="focus-ring flex min-h-8 w-fit items-center gap-1 rounded-sm pr-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4" aria-hidden="true" /> {back.label}
        </Link>
      ) : null}
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="min-w-0 text-3xl leading-tight font-extrabold tracking-tight wrap-anywhere sm:text-4xl">{title}</h1>
        {action}
      </div>
      {children}
    </header>
  );
}
