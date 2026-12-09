import { Collapsible } from "@base-ui/react/collapsible";
import type { LibraryFinding } from "@/lib/types";
import { cn } from "../lib/cn";
import { LibraryChip } from "./LibraryChip";

const title = "flex items-center gap-1.5 text-label font-medium text-fg-muted";

function Count({ value }: { value: number }) {
  return <span className="font-mono text-meta font-normal text-fg-faint">{value}</span>;
}

function Chips({ findings }: { findings: LibraryFinding[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {findings.map((finding) => (
        <LibraryChip key={finding.id} finding={finding} />
      ))}
    </ul>
  );
}

export function Libraries({ findings }: { findings: LibraryFinding[] }) {
  return (
    <section className="mt-5 px-4" aria-labelledby="libraries-title">
      <h2 id="libraries-title" className={cn(title, "mb-2")}>
        Libraries
        <Count value={findings.length} />
      </h2>
      <Chips findings={findings} />
    </section>
  );
}

export function Analytics({ findings }: { findings: LibraryFinding[] }) {
  return (
    <Collapsible.Root render={<section className="mt-4 px-4" />}>
      <h2>
        <Collapsible.Trigger className="group -mx-1.5 flex h-6 w-[calc(100%+0.75rem)] cursor-pointer items-center justify-between rounded-md px-1.5 outline-none transition-colors hover:bg-bg-muted focus-visible:outline-2 focus-visible:outline-fg">
          <span className={title}>
            Analytics
            <Count value={findings.length} />
          </span>
          <span
            className="flex items-center gap-1 text-meta text-fg-faint group-hover:text-fg-muted"
            data-capture-exclude=""
          >
            <span className="group-data-panel-open:hidden">Show</span>
            <span className="hidden group-data-panel-open:inline">Hide</span>
            <svg
              viewBox="0 0 16 16"
              width="12"
              height="12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform duration-150 group-data-panel-open:rotate-180"
              aria-hidden="true"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </span>
        </Collapsible.Trigger>
      </h2>
      <Collapsible.Panel
        keepMounted
        data-capture-expand=""
        className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-150 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
      >
        <div className="pt-2">
          <Chips findings={findings} />
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
