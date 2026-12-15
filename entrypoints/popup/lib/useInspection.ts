import { useCallback, useEffect, useRef, useState } from "react";
import { type InspectResult, inspectActiveTab } from "@/lib/inspect";

export function useInspection() {
  const [result, setResult] = useState<InspectResult | null>(null);
  const [scanning, setScanning] = useState(true);
  const activeScan = useRef<AbortController | null>(null);

  const inspect = useCallback(async () => {
    activeScan.current?.abort();
    const controller = new AbortController();
    activeScan.current = controller;
    setScanning(true);
    const publish = (result: InspectResult) => {
      if (controller.signal.aborted) return;
      setResult(result);
      setScanning(false);
    };
    publish(await inspectActiveTab(publish, controller.signal));
  }, []);

  useEffect(() => {
    inspect();
    return () => activeScan.current?.abort();
  }, [inspect]);

  return { result, rescanning: scanning && result !== null, inspect };
}
