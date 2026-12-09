import type { ComponentProps } from "react";
import { cn } from "../lib/cn";

interface IconButtonProps extends ComponentProps<"button"> {
  label: string;
}

export function IconButton({ label, className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cn(
        "grid size-7 cursor-pointer place-items-center rounded-md text-fg-muted transition-colors hover:not-disabled:bg-bg-muted hover:not-disabled:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:cursor-default disabled:opacity-50",
        className,
      )}
    />
  );
}
