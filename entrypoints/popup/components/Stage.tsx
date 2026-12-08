import type { ReactNode } from "react";
import type { Rendering } from "@/lib/types";
import { cn } from "../cn";

const VERDICT = {
  server: { detail: "SSR / SSG", title: "Server-rendered", dot: "bg-ok" },
  client: { detail: "CSR", title: "Client-rendered", dot: "bg-warn" },
} as const;

interface StageProps {
  host?: string;
  rendering?: Rendering;
  onRescan: () => void;
  busy?: boolean;
  children?: ReactNode;
}

export function Stage({ host, rendering, onRescan, busy = false, children }: StageProps) {
  return (
    <div className="relative overflow-hidden border-b border-line bg-bg-subtle">
      <div
        className="absolute inset-0 bg-[radial-gradient(var(--color-line-strong)_1px,transparent_1px)] bg-size-[12px_12px] mask-[radial-gradient(ellipse_at_50%_55%,black,transparent_70%)]"
        aria-hidden="true"
      />
      <header className="relative flex h-11 items-center gap-2 pr-2 pl-4">
        <span className="min-w-0 flex-1 truncate text-label font-medium text-fg-muted">
          {host ?? "Stack Lens"}
        </span>
        {rendering && rendering.verdict !== "unknown" && (
          <RenderingPill verdict={rendering.verdict} />
        )}
        <RescanButton onClick={onRescan} disabled={busy} />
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
    <button
      type="button"
      className="grid size-7 cursor-pointer place-items-center rounded-md text-fg-muted transition-colors hover:not-disabled:bg-bg-muted hover:not-disabled:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:cursor-default disabled:opacity-50"
      onClick={onClick}
      disabled={disabled}
      aria-label="Rescan"
      title="Rescan"
    >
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
    </button>
  );
}
