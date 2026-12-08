import { cn } from "../cn";

export function Version({ value, className }: { value?: string; className?: string }) {
  return value ? (
    <span className={cn("font-mono text-meta text-fg-faint", className)}>{value}</span>
  ) : null;
}
