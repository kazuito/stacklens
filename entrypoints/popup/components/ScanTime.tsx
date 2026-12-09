import { Popover } from "@base-ui/react/popover";
import type { CSSProperties } from "react";
import type { Report } from "@/lib/types";
import { cn } from "../cn";
import { type TimelineRow, timelineGroups } from "../timeline";

const BAR = {
  network: "bg-ok",
  analysis: "bg-info",
} as const;

export function ScanTime({ report }: { report: Report }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={150}
        aria-label={`Scan time ${report.durationMs}ms`}
        data-capture-plain=""
        className="cursor-pointer rounded-sm font-mono text-meta text-fg-faint underline decoration-fg-faint/50 decoration-dotted underline-offset-3 outline-none transition-colors hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-fg data-popup-open:text-fg-muted"
      >
        {report.durationMs}ms
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="top" align="end" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="w-80 max-w-(--available-width) origin-(--transform-origin) rounded-lg border border-line bg-bg px-3 py-2.5 shadow-lg shadow-black/8 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:shadow-black/50">
            <div className="flex items-baseline justify-between">
              <Popover.Title className="text-label font-medium">Scan time</Popover.Title>
              <span className="font-mono text-meta text-fg">{report.durationMs}ms</span>
            </div>
            {timelineGroups(report).map(({ id, label, rows }) => (
              <section key={id} className="mt-2">
                <h3 className="text-meta text-fg-faint">{label}</h3>
                <ul className="mt-0.5">
                  {rows.map((row) => (
                    <Row key={row.label} row={row} bar={BAR[id]} />
                  ))}
                </ul>
              </section>
            ))}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Row({ row: { label, duration, offset, width }, bar }: { row: TimelineRow; bar: string }) {
  return (
    <li className="grid h-4.5 grid-cols-[--spacing(22)_1fr_--spacing(12)] items-center gap-2 text-meta text-fg-muted">
      <span className="truncate">{label}</span>
      <span className="relative h-2" aria-hidden="true">
        <span
          style={{ "--offset": offset, "--width": width } as CSSProperties}
          className={cn(
            "absolute inset-y-0 left-[min(var(--offset)*100%,100%-2px)] w-[max(var(--width)*100%,2px)] rounded-[1px]",
            bar,
          )}
        />
      </span>
      <span className="text-right font-mono">{duration}</span>
    </li>
  );
}
