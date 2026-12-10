// biome-ignore-all lint/suspicious/noExplicitAny: bundler runtimes are untyped by nature

import { WIDGET_MODE } from "../../types";
import { type Definition, derive } from "../definition";
import { win } from "../page";

const PUBLIC_SECOND_LEVELS = new Set([
  "co",
  "com",
  "ac",
  "or",
  "ne",
  "go",
  "gov",
  "net",
  "org",
  "edu",
]);

function site(hostname: string): string {
  const labels = hostname.split(".");
  const keep = labels.at(-1)?.length === 2 && PUBLIC_SECOND_LEVELS.has(labels.at(-2) ?? "") ? 3 : 2;
  return labels.slice(-keep).join(".");
}

function hostOf(url: string): string | undefined {
  try {
    return new URL(url, location.href).hostname;
  } catch {
    return undefined;
  }
}

function isSameSite(host: string): boolean {
  return site(host) === site(location.hostname);
}

type RuntimeScope = "page" | "widget" | "unknown";

const WIDGET_CHUNKS =
  /^(?:webpackChunk(?:StripeJSouter|_klaviyo_onsite_modules|_rebuy|ConcertAds|_marfeel_marfeel_sdk|_osano_cmp_consent_manager|_termly_web_resource_blocker|_segment_analytics_next)|webpackChunk:NRBA-\d+\.\d+\.\d+\.PROD|webpackJsonpPFJukebox|rspackChunk(?:jwplayer|fireball))$/;

function runtimeScope(key: string, publicPath: unknown): RuntimeScope {
  if (WIDGET_CHUNKS.test(key)) return "widget";
  if (typeof publicPath !== "string") return "unknown";
  const host = hostOf(publicPath);
  if (key === "webpackChunkDestination" && host === "cdn.segment.com") return "widget";
  return host && isSameSite(host) ? "page" : "unknown";
}

interface ChunkRuntime {
  rspack: boolean;
  /** Rspack 1.x injects `__webpack_require__.ruid` by default */
  rspackVersion?: string;
  scope: RuntimeScope;
}

/**
 * A chunk pushed into a live webpack 5 / Rspack loading global receives `__webpack_require__`.
 * The runtime skips chunks it has installed, so every scan pushes a new id.
 */
const chunkRuntimes = derive((ctx): ChunkRuntime[] => {
  const probeId = `__stacklens_probe_${Date.now()}_${Math.random().toString(36).slice(2)}__`;
  const runtimes: ChunkRuntime[] = [];
  for (const key of ctx.snapshot.windowKeys) {
    if (key.startsWith("webpackJsonp")) {
      runtimes.push({ rspack: false, scope: WIDGET_CHUNKS.test(key) ? "widget" : "page" });
      continue;
    }
    if (!/^(webpack|rspack)Chunk/.test(key)) continue;
    let require: any;
    try {
      const chunks = win[key];
      if (!Array.isArray(chunks) || chunks.push === Array.prototype.push) continue;
      chunks.push([[probeId], {}, (r: any) => (require = r)]);
    } catch {
      continue;
    }
    if (!require) continue;
    const ruid = typeof require.ruid === "string" ? require.ruid : "";
    const rspackVersion = /^bundler=rspack@(.+)$/.exec(ruid)?.[1];
    runtimes.push({
      rspack: key.startsWith("rspackChunk") || ruid.startsWith("bundler=rspack"),
      rspackVersion: rspackVersion ?? (key.startsWith("rspackChunk") ? "2+" : undefined),
      scope: runtimeScope(key, require.p),
    });
  }
  return runtimes;
});

const preferredRuntimes = derive((ctx) => {
  const runtimes = chunkRuntimes(ctx);
  const firstParty = runtimes.filter(({ scope }) => scope === "page");
  return firstParty.length ? firstParty : runtimes;
});

function moduleScriptUrls(): string[] {
  const urls = [
    ...[...document.querySelectorAll<HTMLScriptElement>("script[type=module][src]")].map(
      (script) => script.src,
    ),
    ...[...document.querySelectorAll<HTMLLinkElement>("link[rel=modulepreload]")].map(
      (link) => link.href,
    ),
  ];
  return urls.filter((url) => {
    const host = hostOf(url);
    return host && isSameSite(host);
  });
}

export const buildDefinitions: Definition[] = [
  {
    id: "vite",
    name: "Vite",
    category: "build",
    signals: [
      { selector: 'script[src*="/@vite/client"]', mode: "Dev server" },
      { selector: "script#vite-legacy-entry, script#vite-legacy-polyfill", mode: "Legacy build" },
      { global: "__vite_is_modern_browser" },
      { when: (ctx) => ctx.has("vitepress"), label: "VitePress build pipeline" },
      {
        when: () => moduleScriptUrls().some((url) => /rolldown-runtime/.test(url)),
        label: "Rolldown runtime module script",
        likely: true,
        mode: "Rolldown (Vite 8+)",
      },
      {
        when: () =>
          moduleScriptUrls().some((url) =>
            /\/assets\/[\w.-]+-(?=[\w-]*[A-Z0-9_])[\w-]{8}\.js$/.test(url),
          ),
        label: "Vite-style hashed module scripts under /assets/",
        likely: true,
      },
    ],
  },
  {
    id: "turbopack",
    name: "Turbopack",
    category: "build",
    signals: [{ global: "TURBOPACK" }, { windowKey: "TURBOPACK_remote_chunk_loading_global_" }],
  },
  {
    id: "rspack",
    name: "Rspack",
    category: "build",
    signals: [
      {
        when: (ctx) => preferredRuntimes(ctx).some(({ rspack }) => rspack),
        label: "Rspack chunk runtime",
        likely: true,
      },
    ],
    version: [
      {
        label: "Rspack runtime",
        read: (ctx) =>
          preferredRuntimes(ctx).find(({ rspack, scope }) => rspack && scope === "page")
            ?.rspackVersion,
      },
    ],
    modes: (ctx) => [
      preferredRuntimes(ctx)
        .filter(({ rspack }) => rspack)
        .every(({ scope }) => scope === "widget") && WIDGET_MODE,
    ],
  },
  {
    id: "webpack",
    name: "webpack",
    category: "build",
    signals: [
      {
        when: (ctx) =>
          preferredRuntimes(ctx).some(({ rspack, scope }) => !rspack && scope === "page"),
        label: "webpack chunk runtime of the page",
      },
      {
        when: (ctx) => preferredRuntimes(ctx).some(({ rspack }) => !rspack),
        label: "webpack chunk runtime",
        likely: true,
      },
    ],
    modes: (ctx) => [
      preferredRuntimes(ctx)
        .filter(({ rspack }) => !rspack)
        .every(({ scope }) => scope === "widget") && WIDGET_MODE,
    ],
  },
  { id: "parcel", name: "Parcel", category: "build", signals: [{ windowKey: "parcelRequire" }] },
  {
    id: "module-federation",
    name: "Module Federation",
    category: "build",
    signals: [{ global: "__FEDERATION__" }],
  },
];
