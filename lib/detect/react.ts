// biome-ignore-all lint/suspicious/noExplicitAny: React fibers are internal, untyped structures

import type { Collector } from "./collector";
import { type PageSnapshot, readProp, win } from "./page";

const FIBER_LIMIT = 40_000;
const CONTEXT_PROVIDER_TAG = 10;

export interface ReactTree {
  roots: any[];
  /** `value` props of every context provider in the tree */
  contextValues: unknown[];
  /** Component display names (minified in production, but libraries often set them explicitly) */
  componentNames: Set<string>;
  /** Marker keys found on component types, e.g. styledComponentId */
  typeMarkers: Set<string>;
  /** Prop names seen on composite components */
  propNames: Set<string>;
}

function rootFromContainer(container: Element, key: string): any {
  return (container as any)[key];
}

function hostRootOf(fiber: any): any {
  let current = fiber;
  for (let i = 0; current?.return && i < 10_000; i++) current = current.return;
  return current;
}

function collectRoots(snapshot: PageSnapshot): any[] {
  const roots = new Set<any>();
  for (const key of Object.keys(document)) {
    if (key.startsWith("__reactContainer$")) roots.add((document as any)[key]);
  }
  for (const element of snapshot.elements) {
    for (const key of Object.keys(element)) {
      if (key.startsWith("__reactContainer$")) roots.add(rootFromContainer(element, key));
    }
    const legacy = (element as any)._reactRootContainer;
    if (legacy) roots.add(legacy._internalRoot?.current ?? legacy.current);
  }
  if (roots.size === 0) {
    const sample = snapshot.expandos.get("__reactFiber$");
    if (sample) {
      const key = Object.keys(sample).find((k) => k.startsWith("__reactFiber$"));
      if (key) roots.add(hostRootOf((sample as any)[key]));
    }
  }
  return [...roots].filter(Boolean);
}

export function walkReact(snapshot: PageSnapshot): ReactTree | null {
  const roots = collectRoots(snapshot);
  if (roots.length === 0) return null;

  const tree: ReactTree = {
    roots,
    contextValues: [],
    componentNames: new Set(),
    typeMarkers: new Set(),
    propNames: new Set(),
  };

  const stack = [...roots];
  let visited = 0;
  while (stack.length > 0 && visited < FIBER_LIMIT) {
    const fiber = stack.pop();
    visited++;
    const type = fiber.type;

    if (fiber.tag === CONTEXT_PROVIDER_TAG && fiber.memoizedProps) {
      tree.contextValues.push(fiber.memoizedProps.value);
    }
    if (type && typeof type !== "string") {
      const named = type.displayName ?? type.render?.displayName ?? type.name;
      if (typeof named === "string" && named.length > 2) tree.componentNames.add(named);
      if (type.styledComponentId) tree.typeMarkers.add("styledComponentId");
      if (type.__emotion_base || type.__emotion_styles) tree.typeMarkers.add("emotion");
      const props = fiber.memoizedProps;
      if (props && typeof props === "object") {
        for (const key of Object.keys(props)) tree.propNames.add(key);
      }
    }

    if (fiber.sibling) stack.push(fiber.sibling);
    if (fiber.child) stack.push(fiber.child);
  }
  return tree;
}

function rendererVersions(): string[] {
  const renderers: Map<number, any> | undefined = win.__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers;
  if (!renderers?.values) return [];
  return [...renderers.values()]
    .map((renderer) => renderer?.version)
    .filter((version): version is string => typeof version === "string");
}

function rootGeneration(root: any): { label: string; version?: string } | null {
  const fiberRoot = root?.stateNode;
  if (!fiberRoot) return null;
  if (fiberRoot.tag === 0) return { label: "Legacy root (ReactDOM.render)" };
  if ("onUncaughtError" in fiberRoot) return { label: "createRoot / hydrateRoot", version: "19+" };
  if ("onRecoverableError" in fiberRoot)
    return { label: "createRoot / hydrateRoot", version: "18" };
  return { label: "Concurrent root" };
}

export function detectReact(collector: Collector, snapshot: PageSnapshot, tree: ReactTree | null) {
  const hasFiber = [...snapshot.expandos.keys()].some((key) => key.startsWith("__reactFiber$"));
  const exactVersion = rendererVersions()[0] ?? readProp(win, "React.version");

  if (!hasFiber && !tree && !exactVersion) {
    if (document.querySelector("[data-reactroot]")) {
      collector.framework("react", "React", "runtime", { version: "≤17", confidence: "likely" });
    }
    return;
  }

  const generation = tree ? rootGeneration(tree.roots[0]) : null;
  collector.framework("react", "React", "runtime", {
    version: exactVersion ?? generation?.version,
    modes: [generation?.label, tree && tree.roots.length > 1 ? `${tree.roots.length} roots` : null],
  });
}
