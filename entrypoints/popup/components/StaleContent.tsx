import type { ReactNode } from "react";
import { cn } from "../lib/cn";

interface StaleContentProps {
  stale: boolean;
  className?: string;
  children: ReactNode;
}

/** Dims the previous result only when a rescan takes long enough to notice. */
export function StaleContent({ stale, className, children }: StaleContentProps) {
  return (
    <div
      aria-busy={stale}
      className={cn(
        "transition-opacity duration-250 ease-out",
        stale && "opacity-50 delay-400",
        className,
      )}
    >
      {children}
    </div>
  );
}
