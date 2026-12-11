import { cn } from "../lib/cn";
import { splitMode } from "../lib/mode";

const base = "max-w-full rounded-sm text-meta/4.5 text-fg-soft";
const gradient = "bg-linear-to-b from-badge-top to-badge-bottom";

export function Badge({ children }: { children: string }) {
  const { label, detail } = splitMode(children);
  if (!detail) {
    return (
      <span className={cn(base, gradient, "truncate px-1.5")} title={children}>
        {children}
      </span>
    );
  }
  return (
    <span className={cn(base, "inline-flex items-stretch")} title={children}>
      <span className={cn(gradient, "shrink-0 rounded-l-sm px-1.5")}>{label}</span>
      <span
        className={cn(
          "min-w-0 truncate rounded-r-sm bg-bg-muted px-1.5 text-fg-faint",
          /[:=]/.test(detail) && "font-mono text-[10.5px]",
        )}
      >
        {detail}
      </span>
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
