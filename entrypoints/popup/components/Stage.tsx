import { Popover } from "@base-ui/react/popover";
import type { CSSProperties, ReactNode } from "react";
import type { Rendering } from "@/lib/types";
import { cn } from "../lib/cn";
import {
  renderingLabels,
  renderingTitle,
  type SignalPart,
  signalParts,
  signalText,
} from "../lib/rendering";
import { useSpin } from "../lib/useSpin";
import { IconButton } from "./IconButton";
import { Logo } from "./Logo";
import { StaleContent } from "./StaleContent";

const VERDICT_DOT = {
  server: "bg-ok",
  client: "bg-warn",
  unknown: "bg-line-strong",
} as const;

interface StageProps {
  host?: string;
  rendering?: Rendering;
  onRescan: () => void;
  busy?: boolean;
  rescanning?: boolean;
  menu: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function Stage({
  host,
  rendering,
  onRescan,
  busy = false,
  rescanning = false,
  menu,
  children,
  className,
}: StageProps) {
  return (
    <div
      className={cn(
        "relative rounded-b-2xl overflow-hidden outline shadow-xs dark:shadow-lg outline-line dark:outline-bg bg-bg-subtle",
        className,
      )}
    >
      <div
        className="absolute inset-0 bg-[radial-gradient(var(--color-line-strong)_1px,transparent_1px)] bg-size-[12px_12px] mask-[radial-gradient(ellipse_at_50%_55%,black,transparent_70%)]"
        aria-hidden="true"
      />
      <header className="relative flex h-11 items-center gap-2 pr-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-label font-medium text-fg-muted">
          {host ?? "StackLens"}
        </span>
        {rendering && rendering.verdict !== "unknown" && <RenderingPill rendering={rendering} />}
        <div className="flex" data-capture-exclude="">
          <RescanButton onClick={onRescan} disabled={busy} rescanning={rescanning} />
          {menu}
        </div>
      </header>
      {children && (
        <StaleContent stale={rescanning} className="relative px-4 pt-1 pb-5">
          {children}
        </StaleContent>
      )}
    </div>
  );
}

function RenderingPill({ rendering }: { rendering: Rendering }) {
  const title = renderingTitle(rendering);
  const [label, alternative] = renderingLabels(rendering);
  return (
    <Popover.Root>
      <Popover.Trigger
        openOnHover
        delay={150}
        aria-label={title}
        className="flex flex-none cursor-pointer rounded-full text-meta font-medium outline-none focus-visible:outline-2 focus-visible:outline-fg"
      >
        <span className="relative z-1 flex h-6 items-center gap-1.5 rounded-full border border-line bg-bg px-2 not-last:ring-2 not-last:ring-bg-subtle">
          <span className={cn("size-1.5 rounded-full", VERDICT_DOT[rendering.verdict])} />
          {label}
        </span>
        {alternative && (
          <span className="-ml-[7px] flex h-6 items-center rounded-r-full border border-line bg-bg-muted pr-2 pl-[11px]">
            {alternative}
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="w-60 max-w-(--available-width) origin-(--transform-origin) rounded-lg border border-line bg-bg px-3 py-2.5 shadow-lg shadow-black/8 outline-none transition-[opacity,scale] duration-100 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 dark:shadow-black/50">
            <Popover.Title className="text-label font-medium">{title}</Popover.Title>
            <Popover.Description render={<ul />} className="mt-2 flex flex-col gap-1.5">
              {rendering.signals.map((signal) => (
                <li key={signalText(signal)} className="flex gap-2 text-meta text-fg-muted">
                  <span className="mt-1.5 size-1 flex-none rounded-full bg-line-strong" />
                  <span className="text-pretty">
                    {signalParts(signal).map((part, index) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: parts are static per signal
                      <Part key={index} part={part} />
                    ))}
                  </span>
                </li>
              ))}
            </Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

function Part({ part: { text, strong, logo, share } }: { part: SignalPart }) {
  if (!strong) return text;
  if (share !== undefined) {
    return (
      <span className="whitespace-nowrap text-fg">
        <span
          style={{ "--share": share } as CSSProperties}
          className="mr-1 inline-block size-2.5 rounded-full border border-(--share-color) p-px align-[-1px] [--share-color:oklch(var(--share-lightness)_0.17_calc(25_+_var(--share)*120))]"
          aria-hidden="true"
        >
          <span className="block size-full rounded-full bg-[conic-gradient(var(--share-color)_calc(var(--share)*360deg),transparent_0)]" />
        </span>
        {text}
      </span>
    );
  }
  if (!logo) return <span className="text-fg">{text}</span>;
  return (
    <span className="whitespace-nowrap text-fg">
      <Logo
        id={logo}
        name={text}
        size="chip"
        className="mr-1 inline-block size-3 align-[-0.15em]"
      />
      {text}
    </span>
  );
}

interface RescanButtonProps {
  onClick: () => void;
  disabled: boolean;
  rescanning: boolean;
}

function RescanButton({ onClick, disabled, rescanning }: RescanButtonProps) {
  const icon = useSpin(rescanning);
  return (
    <IconButton
      label="Rescan"
      onClick={rescanning ? undefined : onClick}
      disabled={disabled}
      aria-disabled={rescanning}
    >
      <svg ref={icon} viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path
          d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2.5v2.75h-2.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </IconButton>
  );
}
