import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function PageMain({ children }: { children: ReactNode }) {
  return (
    <main className="@container/page mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-9 px-4 pt-6 pb-32 sm:px-6 md:pt-14 md:pb-20">
      {children}
    </main>
  );
}

export function PageHeading({ title, back, action, media, children }: {
  title: ReactNode;
  back?: { href: string; label: string };
  action?: ReactNode;
  media?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="grid gap-5 px-1">
      {back ? (
        <Link href={back.href} className="focus-ring group flex w-fit items-center gap-2.5 rounded-full pr-2 text-[0.9375rem] font-medium text-muted-foreground hover:text-foreground">
          <span className="grid size-9 place-items-center rounded-full bg-tonal transition-colors group-hover:bg-tonal-hover">
            <ArrowLeft className="size-4" aria-hidden="true" />
          </span>
          {back.label}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4">
        {media}
        <div className={cn("grid min-w-0 gap-1.5", action ? "grow basis-60" : "flex-1")}>
          <h1 className="text-4xl leading-[1.05] font-semibold tracking-[-0.035em] wrap-anywhere sm:text-5xl">{title}</h1>
          {children}
        </div>
        {action}
      </div>
    </header>
  );
}
