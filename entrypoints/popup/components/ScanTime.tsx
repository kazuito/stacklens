import { Popover } from "@base-ui/react/popover";
import type { CSSProperties } from "react";
import type { Report } from "@/lib/types";
import { cn } from "../lib/cn";
import { scanTimeline } from "../lib/timeline";

const KINDS = {
  network: { label: "Network", color: "bg-ok" },
  analysis: { label: "Analysis", color: "bg-info" },
} as const;

const COLUMNS = "grid grid-cols-[--spacing(22)_1fr_--spacing(12)] gap-2";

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
            <div className="flex items-baseline gap-1.5">
              <Popover.Title className="text-label font-medium">Scan time</Popover.Title>
              <span className="font-mono text-meta text-fg-muted">{report.durationMs}ms</span>
              <span className="ml-auto flex gap-2.5 text-meta text-fg-faint">
                {Object.values(KINDS).map(({ label, color }) => (
                  <span key={label} className="flex items-center gap-1">
                    <span className={cn("size-1.5 rounded-[1px]", color)} />
                    {label}
                  </span>
                ))}
              </span>
            </div>
            <Waterfall report={report} />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Waterfall({ report }: { report: Report }) {
  const { rows, ticks } = scanTimeline(report);
  return (
    <div className="relative mt-2 pt-4.5 text-meta">
      <div className={cn(COLUMNS, "absolute inset-0")} aria-hidden="true">
        <div className="relative col-start-2">
          {ticks.map(({ label, offset }) => (
            <span
              key={label}
              style={{ "--offset": offset } as CSSProperties}
              className="absolute inset-y-0 left-[calc(var(--offset)*100%)]"
            >
              <span className="absolute -translate-x-1/2 font-mono text-fg-faint">{label}</span>
              <span className="absolute top-4.5 bottom-0 w-px bg-line" />
            </span>
          ))}
        </div>
      </div>
      <ol className="relative">
        {rows.map(({ label, kind, duration, offset, width }) => (
          <li key={label} className={cn(COLUMNS, "h-4.5 items-center text-fg-muted")}>
            <span className="truncate">{label}</span>
            <span className="relative h-2" aria-hidden="true">
              <span
                style={{ "--offset": offset, "--width": width } as CSSProperties}
                className={cn(
                  "absolute inset-y-0 left-[min(var(--offset)*100%,100%-2px)] w-[max(var(--width)*100%,2px)] rounded-[1px]",
                  KINDS[kind].color,
                )}
              />
            </span>
            <span className="text-right font-mono">{duration}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
