// biome-ignore-all lint/suspicious/noExplicitAny: bundler runtimes are untyped by nature

import { type Definition, derive } from "../definition";
import { win } from "../page";

const PROBE_CHUNK_ID = "__stack_lens_probe__";

/** Rspack 1.x injects `__webpack_require__.ruid` by default; a chunk pushed into a live loading global receives `__webpack_require__` */
const rspackUniqueId = derive((ctx): string | undefined => {
  for (const key of ctx.snapshot.windowKeys) {
    if (!/^(webpack|rspack)Chunk/.test(key)) continue;
    const chunks = win[key];
    if (!Array.isArray(chunks) || chunks.push === Array.prototype.push) continue;
    let ruid: unknown;
    chunks.push([[PROBE_CHUNK_ID], {}, (require: any) => (ruid = require?.ruid)]);
    if (typeof ruid === "string") return ruid;
  }
  return undefined;
});

function moduleScriptUrls(): string[] {
  return [
    ...[...document.querySelectorAll<HTMLScriptElement>("script[type=module][src]")].map(
      (script) => script.src,
    ),
    ...[...document.querySelectorAll<HTMLLinkElement>("link[rel=modulepreload]")].map(
      (link) => link.href,
    ),
  ];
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
        when: () => moduleScriptUrls().some((url) => /rolldown-runtime/.test(url)),
        likely: true,
        mode: "Rolldown (Vite 8+)",
      },
      {
        when: () => moduleScriptUrls().some((url) => /\/assets\/[\w.-]+-[\w-]{8}\.js$/.test(url)),
        likely: true,
      },
    ],
  },
  { id: "turbopack", name: "Turbopack", category: "build", signals: [{ global: "TURBOPACK" }] },
  {
    id: "rspack",
    name: "Rspack",
    category: "build",
    signals: [{ windowKey: "rspackChunk", version: "2+" }],
    version: [(ctx) => /^bundler=rspack@(.+)$/.exec(rspackUniqueId(ctx) ?? "")?.[1]],
  },
  {
    id: "webpack",
    name: "webpack",
    category: "build",
    when: (ctx) => !ctx.has("rspack"),
    signals: [{ windowKey: "webpackChunk" }, { windowKey: "webpackJsonp" }],
  },
  { id: "parcel", name: "Parcel", category: "build", signals: [{ windowKey: "parcelRequire" }] },
  {
    id: "module-federation",
    name: "Module Federation",
    category: "build",
    signals: [{ global: "__FEDERATION__" }],
  },
];
