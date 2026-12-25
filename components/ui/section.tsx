import * as React from "react"
import { cn } from "@/lib/utils"

/** A ruled page section. Wide screens put the heading beside the content. */
function Section({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="section"
      className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-5 border-t py-8 first:border-t-0 first:pt-0 last:pb-0 lg:grid-cols-[16rem_minmax(0,1fr)]",
        className
      )}
      {...props}
    />
  )
}

function SectionHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="section-header"
      className={cn("grid min-w-0 content-start gap-1.5", className)}
      {...props}
    />
  )
}

function SectionTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="section-title"
      className={cn("wrap-anywhere text-xl leading-tight font-bold tracking-tight", className)}
      {...props}
    />
  )
}

function SectionDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="section-description"
      className={cn("wrap-anywhere text-sm leading-relaxed text-muted-foreground", className)}
      {...props}
    />
  )
}

function SectionContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="section-content"
      className={cn("min-w-0 lg:col-start-2", className)}
      {...props}
    />
  )
}

export { Section, SectionHeader, SectionTitle, SectionDescription, SectionContent }
