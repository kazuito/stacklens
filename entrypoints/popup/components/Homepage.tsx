import type { ReactNode } from "react";
import { homepageFor } from "@/lib/links";
import { cn } from "../cn";

interface HomepageProps {
  id: string;
  className?: string;
  linkClassName?: string;
  children: ReactNode;
}

export function Homepage({ id, className, linkClassName, children }: HomepageProps) {
  const url = homepageFor(id);
  if (!url) return <span className={className}>{children}</span>;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "outline-none focus-visible:outline-2 focus-visible:outline-fg",
        className,
        linkClassName,
      )}
    >
      {children}
    </a>
  );
}
