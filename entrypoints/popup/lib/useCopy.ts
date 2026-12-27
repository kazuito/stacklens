import { useEffect, useState } from "react";

export type CopyState = "idle" | "copied" | "failed";

/** Runs a copy and reports how it went for a moment */
export function useCopy() {
  const [state, setState] = useState<CopyState>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 1500);
    return () => clearTimeout(timer);
  }, [state]);

  const run = (copy: () => Promise<void>) => {
    copy().then(
      () => setState("copied"),
      () => setState("failed"),
    );
  };

  return { state, run };
}
