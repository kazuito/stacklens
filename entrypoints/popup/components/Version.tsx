import { cn } from "../lib/cn";

export function Version({ value, className }: { value?: string; className?: string }) {
  return value ? (
    <span
      className={cn("max-w-28 shrink-0 truncate font-mono text-meta text-fg-faint", className)}
      title={value}
    >
      {value}
    </span>
  ) : null;
}
