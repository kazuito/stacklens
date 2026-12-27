import { logoFor } from "@/lib/logos";
import { cn } from "../lib/cn";

const SIZE = {
  chip: { box: "size-3.5", fallback: "rounded-[3px] bg-bg-muted text-[9px]" },
  machine: { box: "size-6", fallback: "text-title" },
  stage: { box: "size-9", fallback: "text-title" },
} as const;

interface LogoProps {
  id: string;
  name: string;
  size: keyof typeof SIZE;
  /** Always the logo for light backgrounds, whatever the theme */
  light?: boolean;
  className?: string;
}

export function Logo({ id, name, size, light = false, className }: LogoProps) {
  const logo = logoFor(id);
  const { box, fallback } = SIZE[size];

  if (!logo) {
    return (
      <span
        className={cn(
          "grid flex-none place-items-center font-semibold text-fg-muted",
          box,
          fallback,
          light && "bg-paper-line text-paper-fg",
          className,
        )}
        aria-hidden="true"
      >
        {name.charAt(0)}
      </span>
    );
  }
  if (light) {
    return (
      <span className={cn("block flex-none", box, className)}>
        <img src={logo.light} alt="" className="block size-full object-contain" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "block flex-none",
        box,
        logo.invertOnDark && "dark:invert dark:hue-rotate-180",
        className,
      )}
    >
      <img src={logo.light} alt="" className="block size-full object-contain dark:hidden" />
      <img src={logo.dark} alt="" className="hidden size-full object-contain dark:block" />
    </span>
  );
}
