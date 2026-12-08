// biome-ignore-all lint/suspicious/noExplicitAny: React fibers are internal, untyped structures

export interface FakeFiber {
  tag: number;
  type: unknown;
  memoizedProps: Record<string, unknown> | null;
  stateNode: unknown;
  child: FakeFiber | null;
  sibling: FakeFiber | null;
  return: FakeFiber | null;
}

const HOST_ROOT = 3;
const CONTEXT_PROVIDER = 10;
const FUNCTION_COMPONENT = 0;
const HOST_COMPONENT = 5;

export function fiber(init: Partial<FakeFiber>, children: FakeFiber[] = []): FakeFiber {
  const node: FakeFiber = {
    tag: HOST_COMPONENT,
    type: "div",
    memoizedProps: null,
    stateNode: null,
    child: null,
    sibling: null,
    return: null,
    ...init,
  };
  children.forEach((child, index) => {
    child.return = node;
    child.sibling = children[index + 1] ?? null;
  });
  node.child = children[0] ?? null;
  return node;
}

/** The FiberRoot shape `createRoot` produces in React 19 */
export const react19FiberRoot = { tag: 1, onUncaughtError: () => {}, onRecoverableError: () => {} };
/** The FiberRoot shape `createRoot` produces in React 18 */
export const react18FiberRoot = { tag: 1, onRecoverableError: () => {} };
/** The FiberRoot shape `ReactDOM.render` produces */
export const legacyFiberRoot = { tag: 0 };

export function hostRoot(children: FakeFiber[] = [], stateNode: unknown = react19FiberRoot) {
  return fiber({ tag: HOST_ROOT, type: null, stateNode }, children);
}

export function provider(value: unknown, children: FakeFiber[] = []): FakeFiber {
  return fiber({ tag: CONTEXT_PROVIDER, type: {}, memoizedProps: { value } }, children);
}

export function component(
  type: Record<string, unknown> | ((...args: any[]) => unknown),
  props: Record<string, unknown> = {},
  children: FakeFiber[] = [],
): FakeFiber {
  return fiber({ tag: FUNCTION_COMPONENT, type, memoizedProps: props }, children);
}

export function mountRoot(container: Element, root: FakeFiber, key = "__reactContainer$test") {
  (container as any)[key] = root;
  return root;
}

/** Mounts a React 19 root holding the given fibers on a fresh `#root` element */
export function renderTree(children: FakeFiber[], stateNode?: unknown): FakeFiber {
  const container = document.createElement("div");
  container.id = "root";
  document.body.append(container);
  return mountRoot(container, hostRoot(children, stateNode));
}
