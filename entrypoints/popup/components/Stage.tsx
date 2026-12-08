import type { ReactNode } from "react";
import type { Rendering } from "@/lib/types";
import { cn } from "../cn";
import { IconButton } from "./IconButton";

const VERDICT = {
  server: { detail: "SSR / SSG", title: "Server-rendered", dot: "bg-ok" },
  client: { detail: "CSR", title: "Client-rendered", dot: "bg-warn" },
} as const;

interface StageProps {
  host?: string;
  rendering?: Rendering;
  onRescan: () => void;
  busy?: boolean;
  menu: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function Stage({
  host,
  rendering,
  onRescan,
  busy = false,
  menu,
  children,
  className,
}: StageProps) {
  return (
    <div className={cn("relative overflow-hidden border-b border-line bg-bg-subtle", className)}>
      <div
        className="absolute inset-0 bg-[radial-gradient(var(--color-line-strong)_1px,transparent_1px)] bg-size-[12px_12px] mask-[radial-gradient(ellipse_at_50%_55%,black,transparent_70%)]"
        aria-hidden="true"
      />
      <header className="relative flex h-11 items-center gap-2 pr-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-label font-medium text-fg-muted">
          {host ?? "StackLens"}
        </span>
        {rendering && rendering.verdict !== "unknown" && (
          <RenderingPill verdict={rendering.verdict} />
        )}
        <div className="flex" data-capture-exclude="">
          <RescanButton onClick={onRescan} disabled={busy} />
          {menu}
        </div>
      </header>
      {children && <div className="relative px-4 pt-1 pb-5">{children}</div>}
    </div>
  );
}

function RenderingPill({ verdict }: { verdict: keyof typeof VERDICT }) {
  const { detail, title, dot } = VERDICT[verdict];
  return (
    <span
      className="flex h-6 items-center gap-1.5 rounded-full border border-line bg-bg px-2 text-meta font-medium"
      title={title}
    >
      <span className={cn("size-1.5 rounded-full", dot)} />
      {detail}
    </span>
  );
}

function RescanButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <IconButton label="Rescan" onClick={onClick} disabled={disabled}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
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
