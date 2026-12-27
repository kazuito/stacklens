// biome-ignore-all lint/suspicious/noExplicitAny: React fibers are internal, untyped structures

import { type PageSnapshot, readProp } from "./page";
import { isWidgetRoot } from "./widgets";

const FIBER_LIMIT = 40_000;
const CONTEXT_PROVIDER_TAG = 10;

export interface ReactTree {
  roots: any[];
  widgetOnly: boolean;
  /** `value` props of every context provider in the tree */
  contextValues: unknown[];
  /** Component display names (minified in production, but libraries often set them explicitly) */
  componentNames: Set<string>;
  /** Markers identified on individual components, e.g. styledComponentId */
  typeMarkers: Set<string>;
  /** Prop names seen on composite components */
  propNames: Set<string>;
}

function hasPhosphorWeights(props: unknown): boolean {
  const weights = readProp(props, "weights");
  if (!weights) return false;
  try {
    return ["bold", "duotone", "fill", "light", "regular", "thin"].every((weight) =>
      Map.prototype.has.call(weights, weight),
    );
  } catch {
    return false;
  }
}

function rootFromContainer(container: Element, key: string): any {
  return (container as any)[key];
}

function hostRootOf(fiber: any): any {
  let current = fiber;
  for (let i = 0; current?.return && i < 10_000; i++) current = current.return;
  return current;
}

function collectRoots(snapshot: PageSnapshot): Map<any, Node> {
  const roots = new Map<any, Node>();
  const add = (fiber: any, container: Node) => {
    const root = readProp(fiber, "stateNode.current") ?? fiber;
    if (root && !roots.has(root)) roots.set(root, container);
  };
  for (const key of Object.keys(document)) {
    if (key.startsWith("__reactContainer$")) add((document as any)[key], document);
  }
  for (const element of snapshot.elements) {
    for (const key of Object.keys(element)) {
      if (key.startsWith("__reactContainer$")) add(rootFromContainer(element, key), element);
    }
    const legacy = (element as any)._reactRootContainer;
    if (legacy) add(legacy._internalRoot?.current ?? legacy.current, element);
  }
  if (roots.size === 0) {
    const sample = snapshot.expandos.get("__reactFiber$");
    if (sample) {
      const key = Object.keys(sample).find((k) => k.startsWith("__reactFiber$"));
      if (key) {
        const root = hostRootOf((sample as any)[key]);
        add(root, root?.stateNode?.containerInfo ?? sample);
      }
    }
  }
  return roots;
}

export function walkReact(snapshot: PageSnapshot): ReactTree | null {
  const roots = collectRoots(snapshot);
  if (roots.size === 0) return null;
  const scoped = [...roots]
    .map(([root, container]) => ({ root, widget: isWidgetRoot(container) }))
    .sort((a, b) => Number(a.widget) - Number(b.widget));

  const tree: ReactTree = {
    roots: scoped.map(({ root }) => root),
    widgetOnly: scoped[0]?.widget ?? false,
    contextValues: [],
    componentNames: new Set(),
    typeMarkers: new Set(),
    propNames: new Set(),
  };

  const stack = [...tree.roots];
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
        if (
          named === "IconBase" &&
          !tree.typeMarkers.has("phosphorWeights") &&
          hasPhosphorWeights(props)
        )
          tree.typeMarkers.add("phosphorWeights");
        for (const key of Object.keys(props)) tree.propNames.add(key);
      }
    }

    if (fiber.sibling) stack.push(fiber.sibling);
    if (fiber.child) stack.push(fiber.child);
  }
  return tree;
}
