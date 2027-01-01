import * as React from "react"
import { cn } from "@/lib/utils"

/** A titled group. Put rows in a `segments` element to join them into one list. */
function Section({ className, ...props }: React.ComponentProps<"section">) {
  return <section data-slot="section" className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3.5", className)} {...props} />
}

function SectionHeader({ title, description, action }: {
  title: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div data-slot="section-header" className="flex min-h-9 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-1">
      <div className="min-w-0 wrap-anywhere">
        <h2 className="text-xl leading-tight font-semibold tracking-[-0.01em]">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

/** One line in a `segments` list: a label with optional detail, and a control at the end. */
function SettingRow({ title, detail, children, className, ...props }: Omit<React.ComponentProps<"div">, "title"> & {
  title: React.ReactNode
  detail?: React.ReactNode
}) {
  return (
    <div data-slot="setting-row" className={cn("flex min-h-19 flex-wrap items-center justify-between gap-x-4 gap-y-2", className)} {...props}>
      <div className="min-w-0 wrap-anywhere">
        <div className="font-medium">{title}</div>
        {detail ? <div className="text-sm leading-snug text-muted-foreground">{detail}</div> : null}
      </div>
      {children}
    </div>
  )
}

/** A `SettingRow` whose control is a text field. The field goes below its label when the page is narrow. */
function FieldRow({ className, ...props }: React.ComponentProps<typeof SettingRow>) {
  return <SettingRow className={cn("grid grid-cols-[minmax(0,1fr)] @xl/page:grid-cols-[minmax(0,1fr)_20rem]", className)} {...props} />
}

export { FieldRow, Section, SectionHeader, SettingRow }
