import { Collapsible } from "@base-ui/react/collapsible";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { logoFor } from "@/lib/logos";
import type { LibraryFinding } from "@/lib/types";
import { cn } from "../lib/cn";
import { cutoutStyle } from "../lib/cutout";
import { LibraryChip } from "./LibraryChip";
import { Logo } from "./Logo";

const title = "flex items-center gap-1.5 text-label font-medium text-fg-muted";

function Count({ value }: { value: number }) {
  return <span className="font-mono text-meta font-normal text-fg-faint">{value}</span>;
}

function Chips({ findings, children }: { findings: LibraryFinding[]; children?: ReactNode }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {findings.map((finding) => (
        <LibraryChip key={finding.id} finding={finding} />
      ))}
      {children}
    </ul>
  );
}

function AnalyticsPill({
  findings,
  ref,
}: {
  findings: LibraryFinding[];
  ref: RefObject<HTMLButtonElement | null>;
}) {
  const label = `Show ${findings.length} analytics`;
  const stacked = findings.slice(0, 3);

  return (
    <li className="flex" data-capture-exclude="">
      <Collapsible.Trigger
        ref={ref}
        aria-label={label}
        title={label}
        className="inline-flex h-6.5 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-bg px-2 outline-none transition-colors hover:border-line-strong hover:bg-bg-muted focus-visible:outline-2 focus-visible:outline-fg data-panel-open:hidden"
      >
        <span className="font-mono text-meta text-fg-muted">+{findings.length}</span>
        <span className="flex items-center">
          {stacked.map((finding, index) => {
            const front = stacked[index + 1];
            return (
              <span
                key={finding.id}
                className={cn(
                  index > 0 && "-ml-1",
                  front && "mask-(--cutout-light) dark:mask-(--cutout-dark)",
                )}
                style={front && cutoutStyle(logoFor(front.id), 10, 1.5)}
              >
                <Logo id={finding.id} name={finding.name} size="chip" />
              </span>
            );
          })}
        </span>
      </Collapsible.Trigger>
    </li>
  );
}

function CollapseButton({ ref }: { ref: RefObject<HTMLButtonElement | null> }) {
  return (
    <Collapsible.Trigger
      ref={ref}
      aria-label="Hide analytics"
      title="Hide analytics"
      data-capture-exclude=""
      className="grid size-6 cursor-pointer place-items-center rounded-md text-fg-faint outline-none transition-colors hover:bg-bg-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-fg"
    >
      <svg
        viewBox="0 0 16 16"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M4 8h8" />
      </svg>
    </Collapsible.Trigger>
  );
}

interface LibrarySectionsProps {
  libraries: LibraryFinding[];
  analytics: LibraryFinding[];
}

export function LibrarySections({ libraries, analytics }: LibrarySectionsProps) {
  const pinned = libraries.length === 0;
  const [open, setOpen] = useState(false);
  const toggled = useRef(false);
  const pill = useRef<HTMLButtonElement>(null);
  const collapse = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    (open ? collapse : pill).current?.focus();
  }, [open]);

  return (
    <Collapsible.Root
      open={open || pinned}
      onOpenChange={(next) => {
        toggled.current = true;
        setOpen(next);
      }}
    >
      {libraries.length > 0 && (
        <section className="mt-5 px-4" aria-labelledby="libraries-title">
          <h2 id="libraries-title" className={cn(title, "mb-2")}>
            Libraries
            <Count value={libraries.length} />
          </h2>
          <Chips findings={libraries}>
            {analytics.length > 0 && <AnalyticsPill findings={analytics} ref={pill} />}
          </Chips>
        </section>
      )}
      {analytics.length > 0 && (
        <Collapsible.Panel
          keepMounted
          data-capture-expand=""
          className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-150 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
        >
          <section className={pinned ? "mt-5 px-4" : "mt-4 px-4"} aria-labelledby="analytics-title">
            <h2
              id="analytics-title"
              className={cn(title, "mb-2 justify-between", !pinned && "h-6")}
            >
              <span className="flex items-center gap-1.5">
                Analytics
                <Count value={analytics.length} />
              </span>
              {!pinned && <CollapseButton ref={collapse} />}
            </h2>
            <Chips findings={analytics} />
          </section>
        </Collapsible.Panel>
      )}
    </Collapsible.Root>
  );
}
