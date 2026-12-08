import type { ReactNode } from "react";

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm bg-bg-muted px-1.5 text-meta/4.5 text-fg-muted">{children}</span>
  );
}

export function LikelyBadge() {
  return (
    <span
      className="rounded-sm border border-dashed border-line-strong px-1.5 text-meta/4 text-fg-muted"
      title="Detected by heuristics"
    >
      Likely
    </span>
  );
}
