import { useCallback, useEffect, useState } from "react";
import { type InspectResult, inspectActiveTab } from "@/lib/inspect";

export function useInspection() {
  const [result, setResult] = useState<InspectResult | null>(null);

  const inspect = useCallback(async () => {
    setResult(null);
    setResult(await inspectActiveTab());
  }, []);

  useEffect(() => {
    inspect();
  }, [inspect]);

  return { result, inspect };
}
