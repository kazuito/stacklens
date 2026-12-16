// biome-ignore-all lint/suspicious/noExplicitAny: page globals and React context values are untyped by nature

import type { Confidence, Evidence } from "../types";
import type { Collector } from "./collector";
import {
  type Definition,
  type DetectContext,
  derive,
  type Mode,
  type Signal,
  type VersionSource,
} from "./definition";
import {
  cssVar,
  hasAttributeMatching,
  metaContents,
  readProp,
  scriptMatch,
  versionString,
  win,
} from "./page";

const CLASS_SAMPLE = 3;
const META_LENGTH = 80;

type Found = Evidence | null;

const metadata = derive(() => new Map<string, string[]>());

function contents(ctx: DetectContext, name: string) {
  const cache = metadata(ctx);
  const values = cache.get(name) ?? metaContents(name);
  cache.set(name, values);
  return values;
}

function hasIdPrefix(prefix: string): boolean {
  return !!document.querySelector(
    `[id^="${prefix}"], [aria-controls^="${prefix}"], [aria-labelledby^="${prefix}"], [aria-describedby^="${prefix}"]`,
  );
}

function matchingClasses(ctx: DetectContext, pattern: RegExp, min: number): string[] | null {
  const tokens: string[] = [];
  for (const token of ctx.snapshot.classTokens) {
    if (pattern.test(token)) tokens.push(token);
    if (tokens.length >= Math.max(min, CLASS_SAMPLE)) break;
  }
  return tokens.length >= min ? tokens.slice(0, CLASS_SAMPLE) : null;
}

function someContext(ctx: DetectContext, predicate: (value: any) => unknown): boolean {
  return (
    ctx.tree?.contextValues.some((value) => {
      if (!value || typeof value !== "object") return false;
      try {
        return !!predicate(value);
      } catch {
        return false;
      }
    }) ?? false
  );
}

/** Drops the query and fragment, which can carry tokens; same-origin scripts keep only their path */
function scriptUrl(url: string): string {
  const clean = url.replace(/[?#].*$/, "");
  try {
    const parsed = new URL(clean, location.href);
    return parsed.origin === location.origin ? parsed.pathname : clean;
  } catch {
    return clean;
  }
}

function metaEvidence(name: string, content: string): Evidence {
  return { kind: "meta", name, content: content.slice(0, META_LENGTH) };
}

function headerMatch(ctx: DetectContext, name: string, pattern?: RegExp) {
  const value = ctx.headers?.get(name);
  if (value == null) return null;
  if (!pattern) return { evidence: { kind: "header", name } satisfies Evidence };
  const match = value.match(pattern);
  return (
    match && {
      evidence: { kind: "header", name, value: match[0] } satisfies Evidence,
      version: match[1],
    }
  );
}

function test(signal: Signal, ctx: DetectContext): Found {
  if ("global" in signal) {
    return readProp(win, signal.global) ? { kind: "global", path: signal.global } : null;
  }
  if ("selector" in signal) {
    return document.querySelector(signal.selector)
      ? { kind: "selector", selector: signal.selector }
      : null;
  }
  if ("attribute" in signal) {
    const name = hasAttributeMatching(ctx.snapshot, signal.attribute);
    return name ? { kind: "attribute", name } : null;
  }
  if ("className" in signal) {
    const tokens = matchingClasses(ctx, signal.className, signal.min ?? 1);
    return tokens ? { kind: "className", tokens } : null;
  }
  if ("idPrefix" in signal) {
    return hasIdPrefix(signal.idPrefix) ? { kind: "idPrefix", prefix: signal.idPrefix } : null;
  }
  if ("cssVar" in signal) {
    const onBody = signal.on === "body";
    if (!cssVar(signal.cssVar, onBody ? document.body : document.documentElement)) return null;
    return { kind: "cssVar", name: signal.cssVar, ...(onBody && { on: "body" as const }) };
  }
  if ("meta" in signal) {
    const content = contents(ctx, signal.meta).find((value) => signal.pattern.test(value));
    return content ? metaEvidence(signal.meta, content) : null;
  }
  if ("windowKey" in signal) {
    const prefix = signal.windowKey;
    const key = ctx.snapshot.windowKeys.find((key) => key.startsWith(prefix));
    return key ? { kind: "windowKey", key } : null;
  }
  if ("script" in signal) {
    const match = scriptMatch(ctx.snapshot, signal.script);
    return match ? { kind: "script", url: scriptUrl(match.input ?? match[0]) } : null;
  }
  if ("header" in signal) {
    return headerMatch(ctx, signal.header, signal.pattern)?.evidence ?? null;
  }
  if ("context" in signal) {
    return someContext(ctx, signal.context) ? { kind: "check", label: signal.label } : null;
  }
  return signal.when(ctx) ? { kind: "check", label: signal.label } : null;
}

function resolveVersion(source: VersionSource, ctx: DetectContext): Found {
  if ("read" in source) {
    const version = source.read(ctx);
    return typeof version === "string" && version
      ? { kind: "check", label: source.label, version }
      : null;
  }
  if ("global" in source) {
    const value = readProp(win, source.global);
    const valid = source.semver
      ? versionString(value)
      : typeof value === "string" && /\d/.test(value);
    if (!valid) return null;
    return { kind: "global", path: source.global, version: `${source.prefix ?? ""}${value}` };
  }
  if ("attribute" in source) {
    const version = document.querySelector(source.selector)?.getAttribute(source.attribute);
    return version ? { kind: "selector", selector: source.selector, version } : null;
  }
  if ("script" in source) {
    const match = scriptMatch(ctx.snapshot, source.script);
    const version = match?.[1];
    return version ? { kind: "script", url: scriptUrl(match.input ?? match[0]), version } : null;
  }
  if ("header" in source) {
    const match = headerMatch(ctx, source.header, source.pattern);
    return match?.version ? { ...match.evidence, version: match.version } : null;
  }
  for (const content of contents(ctx, source.meta)) {
    const version = content.match(source.pattern)?.[1];
    if (version) return { ...metaEvidence(source.meta, content), version };
  }
  return null;
}

interface Match {
  version?: string;
  modes: Mode[];
  confidence: Confidence;
  evidence: Evidence[];
}

function evaluate(definition: Definition, ctx: DetectContext): Match | null {
  if (definition.when && !definition.when(ctx)) return null;

  let certain = false;
  let fallbackVersion: string | undefined;
  const modes: Mode[] = [];
  const evidence: Evidence[] = [];
  for (const signal of definition.signals ?? []) {
    const found = test(signal, ctx);
    if (!found) continue;
    const key = JSON.stringify(found);
    if (signal.likely) found.likely = true;
    else certain = true;
    if (signal.mode) modes.push(signal.mode);
    fallbackVersion ??= signal.version;
    if (!evidence.some((item) => JSON.stringify({ ...item, likely: undefined }) === key)) {
      evidence.push(found);
    }
  }

  let version: string | undefined;
  for (const source of definition.version ?? []) {
    const found = resolveVersion(source, ctx);
    if (!found) continue;
    version = found.version;
    certain = true;
    const { version: _, ...matched } = found;
    const same = evidence.find((item) => JSON.stringify(item) === JSON.stringify(matched));
    if (same) same.version = version;
    else evidence.push(found);
    break;
  }
  if (!evidence.length) return null;

  return {
    version: version ?? fallbackVersion,
    modes: [...modes, ...(definition.modes?.(ctx) ?? [])],
    confidence: certain ? "certain" : "likely",
    evidence,
  };
}

export function runDefinitions(
  definitions: Definition[],
  ctx: DetectContext,
  collector: Collector,
): void {
  for (const definition of definitions) {
    try {
      const match = evaluate(definition, ctx);
      if (!match) continue;
      if ("role" in definition) {
        const role = typeof definition.role === "function" ? definition.role(ctx) : definition.role;
        collector.framework(definition.id, definition.name, role, match);
      } else if ("tier" in definition) {
        collector.server(definition.id, definition.name, definition.tier, match);
      } else {
        collector.library(definition.id, definition.name, definition.category, match);
      }
    } catch {
      // A broken definition must not stop the others on unusual pages
    }
  }
}
