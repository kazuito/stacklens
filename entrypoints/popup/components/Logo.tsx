import { logoFor } from "@/lib/logos";

const SIZE = {
  chip: { box: "size-3.5", fallback: "rounded-[3px] bg-bg-muted text-[9px]" },
  tile: { box: "size-4.5", fallback: "text-meta" },
  primary: { box: "size-5.5", fallback: "text-meta" },
} as const;

interface LogoProps {
  id: string;
  name: string;
  size: keyof typeof SIZE;
}

export function Logo({ id, name, size }: LogoProps) {
  const logo = logoFor(id);
  const { box, fallback } = SIZE[size];

  if (!logo) {
    return (
      <span
        className={`grid flex-none place-items-center font-semibold text-fg-muted ${box} ${fallback}`}
        aria-hidden="true"
      >
        {name.charAt(0)}
      </span>
    );
  }
  return (
    <picture
      className={`block flex-none ${box} ${logo.invertOnDark ? "dark:invert dark:hue-rotate-180" : ""}`}
    >
      <source srcSet={logo.dark} media="(prefers-color-scheme: dark)" />
      <img src={logo.light} alt="" className="block size-full object-contain" />
    </picture>
  );
}
