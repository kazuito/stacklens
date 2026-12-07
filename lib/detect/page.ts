// biome-ignore-all lint/suspicious/noExplicitAny: page globals and DOM expandos are untyped by nature

const ELEMENT_LIMIT = 6000;

export const win = window as any;

export interface PageSnapshot {
  elements: Element[];
  /** Expando keys found on DOM nodes, e.g. "__reactFiber$abc" → first element that has it */
  expandos: Map<string, Element>;
  classTokens: Set<string>;
  attributeNames: Set<string>;
  windowKeys: string[];
}

export function snapshotPage(): PageSnapshot {
  const elements = Array.from(document.querySelectorAll("*")).slice(0, ELEMENT_LIMIT);
  const expandos = new Map<string, Element>();
  const classTokens = new Set<string>();
  const attributeNames = new Set<string>();

  for (const element of elements) {
    for (const key of Object.keys(element)) {
      const prefix = key.replace(/\$.*$/, "$");
      if (!expandos.has(prefix)) expandos.set(prefix, element);
    }
    for (const token of element.classList) classTokens.add(token);
    for (const attribute of element.getAttributeNames()) attributeNames.add(attribute);
  }

  return {
    elements,
    expandos,
    classTokens,
    attributeNames,
    windowKeys: Object.keys(window),
  };
}

export function readProp(target: unknown, path: string): any {
  let current: any = target;
  for (const key of path.split(".")) {
    if (current == null) return undefined;
    try {
      current = current[key];
    } catch {
      return undefined;
    }
  }
  return current;
}

export function meta(name: string): string | null {
  return document.querySelector(`meta[name="${name}"]`)?.getAttribute("content") ?? null;
}

export function hasClassMatching(snapshot: PageSnapshot, pattern: RegExp): string | null {
  for (const token of snapshot.classTokens) if (pattern.test(token)) return token;
  return null;
}

export function hasAttributeMatching(snapshot: PageSnapshot, pattern: RegExp): string | null {
  for (const name of snapshot.attributeNames) if (pattern.test(name)) return name;
  return null;
}

export function cssVar(name: string, element: Element = document.documentElement): string {
  return getComputedStyle(element).getPropertyValue(name).trim();
}
