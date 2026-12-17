import { cn } from "../lib/cn";

interface VersionProps {
  value?: string;
  title?: string;
  className?: string;
}

export function Version({ value, title = value, className }: VersionProps) {
  return value ? (
    <span
      className={cn("max-w-28 shrink-0 truncate font-mono text-meta text-fg-faint", className)}
      title={title}
    >
      {value}
    </span>
  ) : null;
}
