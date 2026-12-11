export function Badge({ children }: { children: string }) {
  return (
    <span
      className="max-w-full truncate rounded-sm bg-linear-to-b from-badge-top to-badge-bottom px-1.5 text-meta/4.5 text-fg-muted"
      title={children}
    >
      {children}
    </span>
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
