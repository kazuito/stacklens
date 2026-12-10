// biome-ignore-all lint/suspicious/noExplicitAny: page globals and React context values are untyped by nature

import type { FrameworkRole, LibraryCategory, ServerTier } from "../types";
import type { PageSnapshot } from "./page";
import type { ReactTree } from "./react";
import type { StyleSources } from "./styles";

export interface DetectContext {
  snapshot: PageSnapshot;
  tree: ReactTree | null;
  styles: StyleSources;
  headers: Headers | null;
  /** Whether a definition evaluated earlier in the list has matched */
  has(id: string): boolean;
}

export type SignalTest =
  /** `readProp(window, path)` is truthy */
  | { global: string }
  | { selector: string }
  /** Some element has an attribute whose name matches */
  | { attribute: RegExp }
  /** At least `min` (default 1) distinct class tokens match */
  | { className: RegExp; min?: number }
  /** An `id` or ARIA id reference starts with the prefix */
  | { idPrefix: string }
  /** The custom property is set on `:root` (default) or `body` */
  | { cssVar: string; on?: "root" | "body" }
  | { meta: string; pattern: RegExp }
  /** A window key starts with the prefix */
  | { windowKey: string }
  /** A loaded script URL matches */
  | { script: RegExp }
  /** The page's response has the header, or its value matches. Evidence shows the matched text only. */
  | { header: string; pattern?: RegExp }
  /** Some React context provider value satisfies the predicate; `label` says what was found */
  | { context: (value: any) => unknown; label: string }
  /** `label` says what was found, e.g. "Preact VNodes on DOM elements" */
  | { when: (ctx: DetectContext) => unknown; label: string };

export type Signal = SignalTest & {
  /** Heuristic evidence: on its own it only yields confidence "likely" */
  likely?: boolean;
  /** Mode added when this signal matches */
  mode?: string;
  /** Version used when no `version` source resolves */
  version?: string;
};

/** A version source that resolves proves the definition, so it counts as a certain signal. */
export type VersionSource =
  /** `semver` only accepts a full version string such as "1.2.3" */
  | { global: string; prefix?: string; semver?: true }
  | { selector: string; attribute: string }
  /** First capture group of the meta tag's content */
  | { meta: string; pattern: RegExp }
  /** First capture group of a loaded script URL */
  | { script: RegExp }
  /** First capture group of the response header */
  | { header: string; pattern: RegExp }
  /** `label` says where the version comes from, e.g. "Rspack runtime" */
  | { read: (ctx: DetectContext) => string | null | undefined; label: string };

export type Mode = string | false | null | undefined;

interface BaseDefinition {
  id: string;
  name: string;
  /** Precondition checked before any signal */
  when?: (ctx: DetectContext) => unknown;
  /** Matches when any signal or version source hits */
  signals?: Signal[];
  /** Tried in order; the first that resolves wins */
  version?: VersionSource[];
  /** Extra modes, evaluated only after a match */
  modes?: (ctx: DetectContext) => Mode[];
}

export interface FrameworkDefinition extends BaseDefinition {
  role: FrameworkRole | ((ctx: DetectContext) => FrameworkRole);
}

export interface LibraryDefinition extends BaseDefinition {
  category: LibraryCategory;
}

export interface ServerDefinition extends BaseDefinition {
  tier: ServerTier;
}

export type Definition = FrameworkDefinition | LibraryDefinition | ServerDefinition;

/** Computes a value once per detection run and shares it between definitions */
export function derive<T>(compute: (ctx: DetectContext) => T): (ctx: DetectContext) => T {
  const cache = new WeakMap<DetectContext, T>();
  return (ctx) => {
    if (!cache.has(ctx)) cache.set(ctx, compute(ctx));
    return cache.get(ctx) as T;
  };
}
