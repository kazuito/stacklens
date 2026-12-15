import { useCallback, useLayoutEffect, useRef } from "react";

const TURN_MS = 650;

/** Turns the icon while `active`, then lets it finish the turn it is in. */
export function useSpin(active: boolean) {
  const spin = useRef<Animation | null>(null);
  const icon = useRef<SVGSVGElement>(null);

  const finishTurn = useCallback(() => {
    const turns = Math.floor(Number(spin.current?.currentTime ?? 0) / TURN_MS) + 1;
    spin.current?.effect?.updateTiming({ iterations: turns });
  }, []);

  useLayoutEffect(() => {
    if (!active || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (spin.current?.playState === "running") {
      spin.current.effect?.updateTiming({ iterations: Number.POSITIVE_INFINITY });
    } else {
      spin.current =
        icon.current?.animate(
          { rotate: ["0deg", "360deg"], easing: "cubic-bezier(0.35, 0, 0.15, 1)" },
          { duration: TURN_MS, iterations: Number.POSITIVE_INFINITY },
        ) ?? null;
    }
    return finishTurn;
  }, [active, finishTurn]);

  return icon;
}
