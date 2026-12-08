# Stack Lens

Chrome extension (MV3) that inspects the current tab's frontend stack (frameworks with mode/version, key libraries) the moment the popup opens.

## Stack

WXT, TypeScript, React 19 (popup only), `@thesvg/icons` (logos), Biome. Package manager: pnpm.

## Commands

- `pnpm dev`: WXT dev mode
- `pnpm build`: build into `.output/chrome-mv3` (load it unpacked from `chrome://extensions`)
- `pnpm compile`: type check
- `pnpm check`: Biome format + lint with fixes (`pnpm lint` checks only)

Run `pnpm compile`, `pnpm lint` and `pnpm build` before finishing a change.

## How it works

1. `entrypoints/popup/App.tsx` calls `inspectActiveTab()` (`lib/inspect.ts`) when it opens.
2. That runs `browser.scripting.executeScript({ world: "MAIN", files: ["/detector.js"] })`. Permissions are only `activeTab` + `scripting`.
3. `entrypoints/detector.ts` is a WXT unlisted script. Its return value, a `Report` from `lib/types.ts`, comes back to the popup. It must stay serializable.
4. It runs in the page's **MAIN world** so it can read page globals and DOM expandos (`__reactFiber$…`, `__vue_app__`).

## Layout

- `lib/detect/index.ts`: entry; fetches the initial HTML and stylesheets, takes a DOM snapshot, runs the detectors.
- `lib/detect/collector.ts`: `Collector` merges findings by id. Calling without `confidence` means `"certain"`; pass `"likely"` for heuristics.
- `lib/detect/page.ts`: DOM snapshot (capped at 6000 elements) and helpers (`readProp`, `cssVar`, `meta`, ...).
- `lib/detect/react.ts`: React fiber walk (roots, context provider values, component names, prop names) and React detection.
- `lib/detect/react-frameworks.ts`: Next.js, React Router (Framework / Data / Declarative mode, route counts), Remix, TanStack Router/Start, Gatsby.
- `lib/detect/other-frameworks.ts`: Vue/Nuxt, Svelte/SvelteKit, Astro, Angular, Solid, Preact, Qwik, Ember, Lit, Alpine, htmx, jQuery, Hotwire, Inertia, VitePress, Docusaurus.
- `lib/detect/libraries.ts`: styling (Tailwind v3/v4 and others), UI components (Radix, Base UI, ...), animation (Motion, GSAP, ...), state, build tools.
- `lib/detect/styles.ts`: reads the CSSOM and stylesheet text (Tailwind header comment, v4 `@property` / `@layer`).
- `lib/detect/rendering.ts`: re-fetches `location.href` to judge server- vs client-rendered from the initial HTML text length; also passes response headers along.
- `lib/logos.ts`: maps finding ids to logos from `@thesvg/icons` (bundled, light/dark variants). Add an entry when you add a detector whose logo exists on thesvg.org; others fall back to a monogram.

## Conventions

- UI text is English. Mode strings in detectors are shown in the UI, so keep them short and in English.
- No evidence/debug strings in findings; collect only what the popup displays.
- Framework `role`: `meta` (meta-framework) > `router` > `runtime`. The popup sorts layers in that order.
- Prefer verified runtime signals (globals, attributes, context shapes) over class-name heuristics. Mark heuristics `confidence: "likely"`.
- Detector code must not throw on odd pages: use `readProp` and guard `typeof` checks.
- No comments that restate the code.

## Testing

No automated tests. To check detection on a real site, open it with agent-browser and evaluate the built `.output/chrome-mv3/detector.js` in the page (wrap it in `Promise.resolve(...)` and print `JSON.stringify` of the result). Sites to compare: linear.app/login (React Router Data mode), reactrouter.com (Framework mode), ui.shadcn.com (Next.js App Router + Tailwind 4 + Radix), nuxt.com, svelte.dev, angular.dev, astro.build, tanstack.com.

## Known gaps

- React version is exact only when React DevTools is installed; otherwise it's inferred from the FiberRoot shape (`18` / `19+`).
- tanstack.com reports TanStack Start but no React; this hasn't been investigated yet.
- No logo on theSVG for Emotion, Lenis, StyleX, AOS, Vuex, Vue I18n, Module Federation (monogram fallback).
