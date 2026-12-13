import type { CSSProperties } from "react";
import type { Logo } from "@/lib/logos";

const ANGLES = 16;
const SOLID = "linear-gradient(#000 0 0)";

/** Masks out the logo stacked on top, widened by `gap` in every direction, through `--cutout-light` / `--cutout-dark`. */
export function cutoutStyle(front: Logo | null, offsetX: number, gap: number): CSSProperties {
  const offsets: [number, number][] = [[offsetX, 0]];
  for (const radius of [gap / 2, gap]) {
    for (let step = 0; step < ANGLES; step++) {
      const angle = (2 * Math.PI * step) / ANGLES;
      offsets.push([offsetX + radius * Math.cos(angle), radius * Math.sin(angle)]);
    }
  }
  const layers = (image: string) => [SOLID, ...offsets.map(() => image)].join(", ");
  const px = (value: number) => `${Math.round(value * 100) / 100}px`;

  return {
    "--cutout-src-light": front ? `url("${front.light}")` : SOLID,
    "--cutout-src-dark": front ? `url("${front.dark}")` : SOLID,
    "--cutout-light": layers("var(--cutout-src-light)"),
    "--cutout-dark": layers("var(--cutout-src-dark)"),
    maskPosition: [
      "0 0",
      ...offsets.map(([x, y]) => `calc(50% + ${px(x)}) calc(50% + ${px(y)})`),
    ].join(", "),
    maskSize: ["100% 100%", ...offsets.map(() => "contain")].join(", "),
    maskRepeat: "no-repeat",
    maskComposite: ["subtract", ...offsets.map(() => "add")].join(", "),
  } as CSSProperties;
}
