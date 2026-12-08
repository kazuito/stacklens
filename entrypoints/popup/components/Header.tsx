import type { Report } from "@/lib/types";

interface HeaderProps {
  report: Report | null;
  onRescan: () => void;
  busy: boolean;
}

export function Header({ report, onRescan, busy }: HeaderProps) {
  return (
    <header className="sticky top-0 z-1 -mx-4 flex h-12 items-center gap-2.5 border-b border-line bg-bg/85 pr-3 pl-4 backdrop-blur-sm backdrop-saturate-180">
      <span className="min-w-0 flex-1 truncate font-medium tracking-[-0.01em]" title={report?.url}>
        {report ? new URL(report.url).host : "Stack Lens"}
      </span>
      {report && <span className="font-mono text-meta text-fg-faint">{report.durationMs}ms</span>}
      <button
        type="button"
        className="grid size-7 cursor-pointer place-items-center rounded-md border border-line bg-bg text-fg-muted transition-colors duration-150 hover:not-disabled:bg-bg-muted hover:not-disabled:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:cursor-default disabled:opacity-50"
        onClick={onRescan}
        disabled={busy}
        aria-label="Rescan"
        title="Rescan"
      >
        <RescanIcon />
      </button>
    </header>
  );
}

function RescanIcon() {
  return (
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
  );
}
