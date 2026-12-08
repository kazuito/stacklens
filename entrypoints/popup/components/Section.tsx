import type { ReactNode } from "react";

interface SectionProps {
  title?: string;
  label?: string;
  count?: number;
  children: ReactNode;
}

export function Section({ title, label, count, children }: SectionProps) {
  return (
    <section className="mt-4" aria-label={title ?? label}>
      {title && (
        <h2 className="mb-2 flex items-center gap-1.5 text-label font-medium text-fg-muted">
          {title}
          {count !== undefined && (
            <span className="font-mono text-meta font-normal text-fg-faint">{count}</span>
          )}
        </h2>
      )}
      {children}
    </section>
  );
}
