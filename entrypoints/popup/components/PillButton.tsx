import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

export function PillButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "h-7.5 cursor-pointer whitespace-nowrap rounded-full border border-line bg-bg px-3 text-label font-medium outline-none transition-colors hover:border-line-strong hover:bg-bg-muted focus-visible:outline-2 focus-visible:outline-fg",
        className,
      )}
    />
  );
}
