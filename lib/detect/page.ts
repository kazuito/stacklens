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
  /** URLs of `<script src>` elements and of scripts the page has fetched */
  scripts: string[];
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
    const classes = Element.prototype.getAttribute.call(element, "class");
    for (const token of classes?.match(/[^\t\n\f\r ]+/g) ?? []) classTokens.add(token);
    for (const attribute of Element.prototype.getAttributeNames.call(element)) {
      attributeNames.add(attribute);
    }
  }

  return {
    elements,
    expandos,
    classTokens,
    attributeNames,
    windowKeys: Object.keys(window),
    scripts: scriptUrls(),
  };
}

function scriptUrls(): string[] {
  const urls = new Set<string>();
  for (const script of document.scripts) if (script.src) urls.add(script.src);
  for (const entry of performance.getEntriesByType("resource") as PerformanceResourceTiming[]) {
    if (entry.initiatorType === "script") urls.add(entry.name);
  }
  return [...urls];
}

export function scriptMatch(snapshot: PageSnapshot, pattern: RegExp): RegExpMatchArray | null {
  for (const url of snapshot.scripts) {
    const match = url.match(pattern);
    if (match) return match;
  }
  return null;
}

/** Whether a same-origin script URL has a path matching `pattern` */
export function sameOriginScriptPath(snapshot: PageSnapshot, pattern: RegExp): boolean {
  return snapshot.scripts.some((src) => {
    try {
      const url = new URL(src, location.href);
      return url.origin === location.origin && pattern.test(url.pathname);
    } catch {
      return false;
    }
  });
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

export function versionString(value: unknown): string | undefined {
  return typeof value === "string" &&
    /^\d+(?:\.\d+)+(?:-[\da-z.-]+)?(?:\+[\da-z.-]+)?$/i.test(value)
    ? value
    : undefined;
}

export function hasMethods(target: unknown, ...paths: string[]): boolean {
  return paths.every((path) => typeof readProp(target, path) === "function");
}

export function globalVersion(path: string) {
  return { global: path, semver: true } as const;
}

/** A version that only counts when the API it belongs to is there, for globals other code could set */
export function apiVersion(path: string, ...methods: string[]) {
  return {
    label: `window.${path}`,
    read: () => (hasMethods(win, ...methods) ? versionString(readProp(win, path)) : undefined),
  };
}

/** For globals that wrap the number in other text, such as "v3.18.3 GA" or "Release 2.13.1" */
export function embeddedVersion(path: string, ...methods: string[]) {
  return {
    label: `window.${path}`,
    read: () => {
      const value = readProp(win, path);
      return typeof value === "string" && hasMethods(win, ...methods)
        ? value.match(/^(?:v|Release )?(\d+(?:\.\d+)+(?:-(?:alpha|beta|rc)[\da-z.-]*)?)/i)?.[1]
        : undefined;
    },
  };
}

export function hasComment(pattern: RegExp): boolean {
  const walker = document.createTreeWalker(document, NodeFilter.SHOW_COMMENT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (pattern.test((node as Comment).data)) return true;
  }
  return false;
}

export function metaContents(name: string): string[] {
  return [...document.querySelectorAll<HTMLMetaElement>("meta[name][content]")]
    .filter((tag) => tag.name.toLowerCase() === name.toLowerCase())
    .map((tag) => tag.content.trim())
    .filter(Boolean);
}

export function hasAttributeMatching(snapshot: PageSnapshot, pattern: RegExp): string | null {
  for (const name of snapshot.attributeNames) if (pattern.test(name)) return name;
  return null;
}

export function cssVar(name: string, element: Element = document.documentElement): string {
  return getComputedStyle(element).getPropertyValue(name).trim();
}
