import { Collapsible } from "@base-ui/react/collapsible";
import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { logoFor } from "@/lib/logos";
import type { LibraryFinding } from "@/lib/types";
import { cn } from "../lib/cn";
import { cutoutStyle } from "../lib/cutout";
import { LibraryChip } from "./LibraryChip";
import { Logo } from "./Logo";

const title = "flex items-center gap-1.5 text-label font-medium text-fg-muted";

const analyticsChip = cn(
  "transition-[opacity,filter,translate,scale] delay-[calc(50ms_+_(sibling-index()_-_1)_*_22ms)] duration-420 ease-out-quint motion-reduce:transition-none",
  "group-data-starting-style/panel:-translate-y-1.5 group-data-starting-style/panel:scale-96 group-data-starting-style/panel:opacity-0 group-data-starting-style/panel:blur-[5px]",
  "group-data-ending-style/panel:-translate-y-1 group-data-ending-style/panel:scale-98 group-data-ending-style/panel:opacity-0 group-data-ending-style/panel:blur-xs",
  "group-data-ending-style/panel:delay-[calc((sibling-count()_-_sibling-index())_*_14ms)] group-data-ending-style/panel:duration-170",
);

const analyticsLabel = cn(
  "flex items-center gap-1.5 transition-[opacity,filter,translate] delay-40 duration-320 ease-out-quint motion-reduce:transition-none",
  "group-data-starting-style/panel:-translate-y-0.75 group-data-starting-style/panel:opacity-0 group-data-starting-style/panel:blur-xs",
  "group-data-ending-style/panel:opacity-0 group-data-ending-style/panel:blur-xs group-data-ending-style/panel:delay-100 group-data-ending-style/panel:duration-160",
);

const collapseMotion = cn(
  "flex transition-[opacity,filter,scale,rotate] delay-90 duration-380 ease-out-quint motion-reduce:transition-none",
  "group-data-starting-style/panel:-rotate-90 group-data-starting-style/panel:scale-60 group-data-starting-style/panel:opacity-0 group-data-starting-style/panel:blur-[3px]",
  "group-data-ending-style/panel:scale-60 group-data-ending-style/panel:opacity-0 group-data-ending-style/panel:delay-0 group-data-ending-style/panel:duration-140",
);

const pillRow = cn(
  "mt-1.5 flex h-6.5 transition-[height,margin-top,display] transition-discrete delay-100 duration-280 ease-out-quint motion-reduce:transition-none",
  "has-data-panel-open:hidden has-data-panel-open:mt-0 has-data-panel-open:h-0 has-data-panel-open:delay-0 has-data-panel-open:duration-380",
);

const pillMotion = cn(
  "flex transition-[opacity,filter,translate,scale] delay-230 duration-240 ease-out-quint motion-reduce:transition-none",
  "has-data-panel-open:translate-y-0.75 has-data-panel-open:scale-92 has-data-panel-open:opacity-0 has-data-panel-open:blur-[2px]",
  "has-data-panel-open:delay-0 has-data-panel-open:duration-190 has-data-panel-open:ease-out",
);

function Count({ value }: { value: number }) {
  return <span className="font-mono text-meta font-normal text-fg-faint">{value}</span>;
}

function Chips({
  findings,
  chipClassName,
  children,
}: {
  findings: LibraryFinding[];
  chipClassName?: string;
  children?: ReactNode;
}) {
  return (
    <ul className="-mt-1.5 flex flex-wrap gap-x-1.5">
      {findings.map((finding) => (
        <LibraryChip key={finding.id} finding={finding} className={cn("mt-1.5", chipClassName)} />
      ))}
      {children}
    </ul>
  );
}

function AnalyticsPill({
  findings,
  toggled,
  ref,
}: {
  findings: LibraryFinding[];
  toggled: boolean;
  ref: RefObject<HTMLButtonElement | null>;
}) {
  const label = `Show ${findings.length} analytics`;
  const stacked = findings.slice(0, 3);

  return (
    <li className={cn(pillRow, toggled && "starting:mt-0 starting:h-0")} data-capture-exclude="">
      <span
        className={cn(
          pillMotion,
          toggled &&
            "starting:translate-y-0.75 starting:scale-92 starting:opacity-0 starting:blur-[2px]",
        )}
      >
        <Collapsible.Trigger
          ref={ref}
          aria-label={label}
          title={label}
          className="inline-flex h-6.5 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-bg px-2 outline-none transition-colors hover:border-line-strong hover:bg-bg-muted focus-visible:outline-2 focus-visible:outline-fg"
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
      </span>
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
  const [everToggled, setEverToggled] = useState(false);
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
        setEverToggled(true);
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
            {analytics.length > 0 && (
              <AnalyticsPill findings={analytics} toggled={everToggled} ref={pill} />
            )}
          </Chips>
        </section>
      )}
      {analytics.length > 0 && (
        <Collapsible.Panel
          keepMounted
          data-capture-expand=""
          className="group/panel h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-380 ease-out-quint data-ending-style:h-0 data-ending-style:delay-60 data-ending-style:duration-280 data-starting-style:h-0 motion-reduce:transition-none"
        >
          <section className={pinned ? "mt-5 px-4" : "mt-4 px-4"} aria-labelledby="analytics-title">
            <h2
              id="analytics-title"
              className={cn(title, "mb-2 justify-between", !pinned && "h-6")}
            >
              <span className={analyticsLabel}>
                Analytics
                <Count value={analytics.length} />
              </span>
              {!pinned && (
                <span className={collapseMotion}>
                  <CollapseButton ref={collapse} />
                </span>
              )}
            </h2>
            <Chips findings={analytics} chipClassName={analyticsChip} />
          </section>
        </Collapsible.Panel>
      )}
    </Collapsible.Root>
  );
}
