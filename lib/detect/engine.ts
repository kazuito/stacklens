// biome-ignore-all lint/suspicious/noExplicitAny: page globals and React context values are untyped by nature

import type { Confidence } from "../types";
import type { Collector } from "./collector";
import type { Definition, DetectContext, Mode, Signal, VersionSource } from "./definition";
import { cssVar, hasAttributeMatching, meta, readProp, scriptMatch, win } from "./page";

function hasIdPrefix(prefix: string): boolean {
  return !!document.querySelector(
    `[id^="${prefix}"], [aria-controls^="${prefix}"], [aria-labelledby^="${prefix}"], [aria-describedby^="${prefix}"]`,
  );
}

function countClasses(ctx: DetectContext, pattern: RegExp, min: number): boolean {
  let count = 0;
  for (const token of ctx.snapshot.classTokens) {
    if (pattern.test(token) && ++count >= min) return true;
  }
  return false;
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

function test(signal: Signal, ctx: DetectContext): boolean {
  if ("global" in signal) return !!readProp(win, signal.global);
  if ("selector" in signal) return !!document.querySelector(signal.selector);
  if ("attribute" in signal) return !!hasAttributeMatching(ctx.snapshot, signal.attribute);
  if ("className" in signal) return countClasses(ctx, signal.className, signal.min ?? 1);
  if ("idPrefix" in signal) return hasIdPrefix(signal.idPrefix);
  if ("cssVar" in signal) {
    return !!cssVar(signal.cssVar, signal.on === "body" ? document.body : document.documentElement);
  }
  if ("meta" in signal) return signal.pattern.test(meta(signal.meta) ?? "");
  if ("windowKey" in signal) {
    const prefix = signal.windowKey;
    return ctx.snapshot.windowKeys.some((key) => key.startsWith(prefix));
  }
  if ("script" in signal) return !!scriptMatch(ctx.snapshot, signal.script);
  if ("context" in signal) return someContext(ctx, signal.context);
  return !!signal.when(ctx);
}

function resolveVersion(source: VersionSource, ctx: DetectContext): string | undefined {
  let value: unknown;
  if (typeof source === "function") value = source(ctx);
  else if ("global" in source) {
    value = readProp(win, source.global);
    if (typeof value !== "string" || !/\d/.test(value)) return undefined;
    if (source.prefix) value = `${source.prefix}${value}`;
  } else if ("attribute" in source) {
    value = document.querySelector(source.selector)?.getAttribute(source.attribute);
  } else if ("script" in source) {
    value = scriptMatch(ctx.snapshot, source.script)?.[1];
  } else value = meta(source.meta)?.match(source.pattern)?.[1];
  return typeof value === "string" && value ? value : undefined;
}

interface Match {
  version?: string;
  modes: Mode[];
  confidence: Confidence;
}

function evaluate(definition: Definition, ctx: DetectContext): Match | null {
  if (definition.when && !definition.when(ctx)) return null;

  let matched = false;
  let certain = false;
  let fallbackVersion: string | undefined;
  const modes: Mode[] = [];
  for (const signal of definition.signals ?? []) {
    if (!test(signal, ctx)) continue;
    matched = true;
    if (!signal.likely) certain = true;
    if (signal.mode) modes.push(signal.mode);
    fallbackVersion ??= signal.version;
  }

  let version: string | undefined;
  for (const source of definition.version ?? []) {
    version = resolveVersion(source, ctx);
    if (version) break;
  }
  if (version) matched = certain = true;
  if (!matched) return null;

  return {
    version: version ?? fallbackVersion,
    modes: [...modes, ...(definition.modes?.(ctx) ?? [])],
    confidence: certain ? "certain" : "likely",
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
      } else {
        collector.library(definition.id, definition.name, definition.category, match);
      }
    } catch {
      // A broken definition must not stop the others on unusual pages
    }
  }
}
