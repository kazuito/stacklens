import { Collector } from "@/lib/detect/collector";
import type { Definition, DetectContext } from "@/lib/detect/definition";
import { definitions } from "@/lib/detect/definitions";
import { runDefinitions } from "@/lib/detect/engine";
import { snapshotPage } from "@/lib/detect/page";
import { walkReact } from "@/lib/detect/react";

type ContextOverrides = Partial<Omit<DetectContext, "has">> & { collector?: Collector };

/** Builds a fresh context from the current document, like `detect()` does */
export function createContext(overrides: ContextOverrides = {}): DetectContext {
  const snapshot = overrides.snapshot ?? snapshotPage();
  const collector = overrides.collector ?? new Collector();
  return {
    snapshot,
    tree: "tree" in overrides ? (overrides.tree ?? null) : walkReact(snapshot),
    styles: overrides.styles ?? { tailwindHeader: null, tailwindV4Rules: false },
    headers: overrides.headers ?? null,
    has: (id) => collector.has(id),
  };
}

export function runAll(
  list: Definition[] = definitions,
  overrides: Omit<ContextOverrides, "collector"> = {},
): Collector {
  const collector = new Collector();
  runDefinitions(list, createContext({ ...overrides, collector }), collector);
  return collector;
}
