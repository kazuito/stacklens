import type { Definition } from "../definition";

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
    id: "webpack",
    name: "webpack / Rspack",
    category: "build",
    signals: [{ windowKey: "webpackChunk" }],
  },
  { id: "parcel", name: "Parcel", category: "build", signals: [{ windowKey: "parcelRequire" }] },
  {
    id: "module-federation",
    name: "Module Federation",
    category: "build",
    signals: [{ global: "__FEDERATION__" }],
  },
];
