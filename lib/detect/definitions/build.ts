// biome-ignore-all lint/suspicious/noExplicitAny: bundler runtimes are untyped by nature

import { type Definition, type DetectContext, derive } from "../definition";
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

function siteOf(url: string): string | undefined {
  try {
    return site(new URL(url, location.href).hostname);
  } catch {
    return undefined;
  }
}

/**
 * The page's own site, plus an asset CDN when another site serves more `<script>` tags than the page's own site does.
 * Lazy webpack chunks remove their tags after loading, so widgets that load many chunks don't count.
 */
const ownSites = derive((): Set<string> => {
  const pageSite = site(location.hostname);
  const counts = new Map<string, number>();
  for (const script of document.scripts) {
    const scriptSite = script.src ? siteOf(script.src) : undefined;
    if (scriptSite) counts.set(scriptSite, (counts.get(scriptSite) ?? 0) + 1);
  }
  const [busiest, count] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [];
  const cdn = busiest && count && count > (counts.get(pageSite) ?? 0) ? [busiest] : [];
  return new Set([pageSite, ...cdn]);
});

function isThirdParty(ctx: DetectContext, url: unknown): boolean {
  if (typeof url !== "string" || !/^(https?:)?\/\//.test(url)) return false;
  const urlSite = siteOf(url);
  return urlSite !== undefined && !ownSites(ctx).has(urlSite);
}

interface ChunkRuntime {
  rspack: boolean;
  /** Rspack 1.x injects `__webpack_require__.ruid` by default */
  rspackVersion?: string;
  /** Loaded from another site's public path, e.g. a chat or donation widget */
  thirdParty: boolean;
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
      runtimes.push({ rspack: false, thirdParty: false });
      continue;
    }
    if (!/^(webpack|rspack)Chunk/.test(key)) continue;
    const chunks = win[key];
    let require: any;
    if (Array.isArray(chunks) && chunks.push !== Array.prototype.push) {
      chunks.push([[probeId], {}, (r: any) => (require = r)]);
    }
    const ruid = typeof require?.ruid === "string" ? require.ruid : "";
    const rspackVersion = /^bundler=rspack@(.+)$/.exec(ruid)?.[1];
    runtimes.push({
      rspack: key.startsWith("rspackChunk") || ruid.startsWith("bundler=rspack"),
      rspackVersion: rspackVersion ?? (key.startsWith("rspackChunk") ? "2+" : undefined),
      thirdParty: isThirdParty(ctx, require?.p),
    });
  }
  return runtimes;
});

/** First-party runtimes; when every runtime comes from another site they are only likely the page's own */
const pageRuntimes = derive((ctx) => {
  const runtimes = chunkRuntimes(ctx);
  const firstParty = runtimes.filter((runtime) => !runtime.thirdParty);
  return { runtimes: firstParty.length ? firstParty : runtimes, likely: !firstParty.length };
});

function moduleScriptUrls(ctx: DetectContext): string[] {
  const urls = [
    ...[...document.querySelectorAll<HTMLScriptElement>("script[type=module][src]")].map(
      (script) => script.src,
    ),
    ...[...document.querySelectorAll<HTMLLinkElement>("link[rel=modulepreload]")].map(
      (link) => link.href,
    ),
  ];
  return urls.filter((url) => !isThirdParty(ctx, url));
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
      {
        when: (ctx) => moduleScriptUrls(ctx).some((url) => /rolldown-runtime/.test(url)),
        likely: true,
        mode: "Rolldown (Vite 8+)",
      },
      {
        when: (ctx) =>
          moduleScriptUrls(ctx).some((url) =>
            /\/assets\/[\w.-]+-(?=[\w-]*[A-Z0-9_])[\w-]{8}\.js$/.test(url),
          ),
        likely: true,
      },
    ],
  },
  { id: "turbopack", name: "Turbopack", category: "build", signals: [{ global: "TURBOPACK" }] },
  {
    id: "rspack",
    name: "Rspack",
    category: "build",
    signals: [
      { when: (ctx) => pageRuntimes(ctx).runtimes.some((runtime) => runtime.rspack), likely: true },
    ],
    version: [
      (ctx) => {
        const { runtimes, likely } = pageRuntimes(ctx);
        return likely ? undefined : runtimes.find((runtime) => runtime.rspack)?.rspackVersion;
      },
    ],
  },
  {
    id: "webpack",
    name: "webpack",
    category: "build",
    signals: [
      {
        when: (ctx) => {
          const { runtimes, likely } = pageRuntimes(ctx);
          return !likely && runtimes.some((runtime) => !runtime.rspack);
        },
      },
      {
        when: (ctx) => {
          const { runtimes, likely } = pageRuntimes(ctx);
          return likely && runtimes.some((runtime) => !runtime.rspack);
        },
        likely: true,
      },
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
