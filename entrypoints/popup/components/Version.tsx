export function Version({
  value,
  className = "text-meta",
}: {
  value?: string;
  className?: string;
}) {
  return value ? <span className={`font-mono text-fg-faint ${className}`}>{value}</span> : null;
}
