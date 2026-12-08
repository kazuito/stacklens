import { Popover } from "@base-ui/react/popover";
import type { FrameworkFinding } from "@/lib/types";

const ROLE = {
  meta: {
    label: "Framework",
    about: "Builds on a UI runtime and adds routing, data loading and server rendering.",
  },
  router: {
    label: "Router",
    about: "Maps URLs to screens and handles navigation without full page loads.",
  },
  runtime: {
    label: "Runtime",
    about: "The UI library that renders components and keeps the DOM in sync with state.",
  },
} as const;

export function RoleDetails({ finding }: { finding: FrameworkFinding }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={150}
        data-capture-plain=""
        className="ml-auto cursor-pointer whitespace-nowrap rounded-sm pl-1 text-meta text-fg-faint underline decoration-fg-faint/50 decoration-dotted underline-offset-3 outline-none transition-colors hover:text-fg-muted focus-visible:outline-2 focus-visible:outline-fg data-popup-open:text-fg-muted"
      >
        {ROLE[finding.role].label}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="w-60 max-w-(--available-width) origin-(--transform-origin) rounded-lg border border-line bg-bg px-3 py-2.5 shadow-lg shadow-black/8 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:shadow-black/50">
            <Popover.Title className="sr-only">{finding.name}</Popover.Title>
            <Popover.Description className="text-meta text-fg-muted">
              {ROLE[finding.role].about}
            </Popover.Description>
            {finding.modes.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1 border-t border-line pt-2">
                {finding.modes.map((mode) => (
                  <li key={mode} className="flex gap-2 text-meta text-fg-muted">
                    <span className="mt-1.5 size-1 flex-none rounded-full bg-line-strong" />
                    {mode}
                  </li>
                ))}
              </ul>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
