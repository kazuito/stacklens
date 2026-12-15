# StackLens

Chrome extension (MV3) that inspects the current tab's frontend stack (frameworks with mode/version, key libraries) the moment the popup opens.

## Field-study shorthand

A message such as `/stacklens 20 sites field-study shopify related sites` requests an end-to-end field study. Read the [StackLens development skill](.claude/skills/stacklens-dev/SKILL.md) and follow its field-study workflow. Use the supplied count and topic to select the sites, then investigate, implement substantiated fixes and high-confidence additions, and verify them. An explicit report-only instruction limits the work to investigation and reporting.

## Stack

WXT, TypeScript, React 19 + Tailwind CSS 4 (popup only), `@thesvg/icons` (logos), Biome. Package manager: pnpm.

## Commands

- `pnpm dev`: WXT dev mode
- `pnpm build`: build into `.output/chrome-mv3` (load it unpacked from `chrome://extensions`)
- `pnpm typecheck`: type check
- `pnpm test`: run the Vitest unit tests once (`pnpm test:watch` to watch, `pnpm coverage` for a v8 coverage report in `coverage/`)
- `pnpm check`: Biome format + lint with fixes (`pnpm lint` checks only)
- `pnpm logos`: render every detector's logo on the popup's light and dark backgrounds into `.output/logo-sheet/` (needs Chrome; set `CHROME_PATH` if it isn't found)
- `pnpm hero`: build, then render the README hero image into `.github/assets/hero.webp` (needs Chrome and ImageMagick)

Run `pnpm typecheck`, `pnpm lint`, `pnpm test` and `pnpm build` before finishing a change.

Git hooks (`lefthook.yml`, installed by `pnpm install`): pre-commit runs `biome check --write` on staged files and re-stages the fixes; pre-push runs `pnpm typecheck` and `pnpm test`. Personal overrides go in the gitignored `lefthook-local.yml`; `LEFTHOOK=0 git commit ...` skips the hooks once.

## How it works

1. `entrypoints/popup/App.tsx` calls `inspectActiveTab()` (`lib/inspect.ts`) when it opens. If the page is still loading or the report has no findings, the popup shows the first result and retries once on the same document.
2. That runs `browser.scripting.executeScript({ world: "MAIN", files: ["/detector.js"] })`. Permissions are only `activeTab` + `scripting`.
3. `entrypoints/detector.ts` is a WXT unlisted script. Its return value, a `Report` from `lib/types.ts`, comes back to the popup. It must stay serializable.
4. It runs in the page's **MAIN world** so it can read page globals and DOM expandos (`__reactFiber$…`, `__vue_app__`).

## Layout

- `lib/detect/index.ts`: entry; fetches the initial HTML and stylesheets, takes a DOM snapshot, walks React, runs all definitions, then reports the `<meta name="generator">` as a fallback library unless a framework already covers it.
- `lib/detect/definition.ts`: the declarative `Definition` / `Signal` / `VersionSource` types, `DetectContext` and `derive()`.
- `lib/detect/engine.ts`: evaluates definitions in order and feeds matches into the `Collector`. Each definition runs in its own try/catch. Every matching signal and the version source that resolved become the finding's `evidence` (structured `Evidence` from `lib/types.ts`: the matched global, selector, attribute name, sampled class names, script URL without query or fragment, or a check's `label`).
- `lib/detect/definitions/`: one file per area (`react`, `vue`, `frameworks`, `styling`, `components`, `animation`, `graphics`, `state`, `build`, `analytics`, `other`); `index.ts` fixes the evaluation order. `browser-libraries`, `browser-ui` and `browser-runtimes` hold legacy and long-tail browser-global libraries of every role and category (RequireJS, Knockout, Riot, Moon, ...); put new detectors in the matching area file, and `page.ts` provides the shared `hasMethods` / `globalVersion` / `versionString` helpers.
- `lib/detect/definitions/servers.ts`: CDNs, proxies, hosting platforms and web servers, read from the headers of the page request `rendering.ts` already makes (no extra request or permission). They go to `Report.servers`, never to the libraries. The popup draws them as a route to the browser (`ServerRoute`); Copy as Markdown lists them under "Served by".
- `lib/detect/preview.ts`: reads the share image (`og:image`, then `twitter:image`), its title (`og:title`, then the document title), description (`og:description`, then the meta description) and the icons to show beside it from the live DOM into `Report.preview`, left out when there is no share image. Apple touch icons come before favicons, the largest (SVG first) of each kind first, with `/apple-touch-icon.png` and `/favicon.ico` as guesses when none is linked. Icons linked for one `prefers-color-scheme` keep it as `scheme`, because the popup theme is not the OS theme. Pages that swap their favicon with a script (github.com) report the one showing now.
- `lib/detect/collector.ts`: `Collector` merges findings by id.
- `lib/detect/page.ts`: DOM snapshot (capped at 6000 elements) and helpers (`readProp`, `cssVar`, `meta`, ...).
- `lib/detect/react.ts`: React fiber walk (roots, context provider values, component names, prop names).
- `lib/detect/styles.ts`: reads the CSSOM and stylesheet text (Tailwind header comment, v4 `@property` / `@layer`).
- `lib/detect/protocol.ts`: reads the HTTP version the page was loaded over from the navigation entry's `nextHopProtocol` into `Report.protocol` (Copy as Markdown lists it as "HTTP version").
- `lib/detect/stopwatch.ts`: `Stopwatch` records when each scan phase ran (`Report.timings`). The page HTML and the stylesheets are fetched in parallel, so phases overlap. Injecting `detector.js` and returning the report happen outside it.
- `lib/detect/rendering.ts`: re-fetches `location.href` and judges server- vs client-rendered, in this order: the framework's own config in the initial HTML (`__NEXT_DATA__` flags, App Router RSC payload + `x-nextjs-prerender`/`x-nextjs-cache`, or the `Cache-Control: no-store` Next.js sends for dynamic routes, Nuxt `data-ssr`/`prerenderedAt`, React Router/Remix `isSpaMode`/`ssr`, SvelteKit `kit.start` hydration data, Angular `ng-server-context`), then server-only hydration markers (`<!--$-->`, `<!--[-->`, `data-hk`, `ngh`, ...), then the share of the text visible now (`checkVisibility`) that was already in the initial HTML (server at 30% or 1000 characters). Pages showing under 50 characters fall back to the initial text length (200). Per-route facts come from the fetched HTML, not live globals, which go stale after client-side navigation. `timing` (SSR vs SSG) is set only from decisive signals (framework flags, static site generator metas), never from CDN cache headers. Framework signals whose page the framework can regenerate in the background (Next.js `getStaticProps` / prerendered, Nuxt and SvelteKit server output) carry `mayRevalidate`, and the popover notes that ISR is possible. Pages that require Trusted Types are read with a regex instead of `DOMParser`. The popup turns the structured `signals` into sentences in `entrypoints/popup/lib/rendering.ts`. Also passes response headers along.
- `entrypoints/popup/`: `App.tsx` composes the popup from `components/`; its hooks and non-UI helpers (`useInspection.ts`, `sort.ts`, `theme.ts`, ...) and their tests live in `entrypoints/popup/lib/`. `Stage` is the dot-grid header (host, rendering pill, rescan) holding the top layer (`TopLayer`); lower layers hang under it as `LayerPlate`s (the dotted role label opens `RoleDetails`, a Base UI `Popover` with what the role means and the layer's modes), then the library chips (`LibrarySection.tsx`; `analytics` findings collapse into a `+N` pill with stacked logos at the end of the chips (each logo is masked by the next one's outline widened by a gap, `lib/cutout.ts`, so they stay apart on any background), which opens them as their own section below, a Base UI `Collapsible` closed again by its `−` button, its chips blurring in one after another (`sibling-index()` delays) and out in reverse order; they start and leave slightly above their place, because an offset below would inflate the panel height Base UI measures; chip rows are spaced by top margins instead of a row gap, so a row left holding only the pill shrinks away with it instead of jumping, and nothing sticks out below the panel; a page with only analytics shows them open with no button); `useInspection.ts` runs the scan (the skeleton is only for the first one; a rescan keeps the previous result on screen while `useSpin.ts` turns the rescan icon in whole turns, and `StaleContent` dims the result only after 400 ms so a quick rescan doesn't flash) and `InspectError` fills the stage when it fails (on restricted pages its logos can be dragged, `DraggableErrorLogos` with `dragology`, loaded lazily; a Chrome Web Store review link hides under the two middle ones, so its text must fit the gap between the outer two), `sort.ts` orders layers and libraries. `SharePreview` is the band below it (at the very bottom) that lays the share image back in perspective with the site icon, the truncated title and description in the corner over a fade and a progressive blur (touch icons edge to edge, favicons padded on a tile, the next icon when one fails to load); the band disappears when the image fails to load. `ServerRoute` is the isometric "Served by" diagram at the bottom of every http(s) page: `route.ts` turns the servers into hops (web server, hosting, proxy, CDN, browser; one hop per tier, an `Unknown` origin when only proxies or CDNs are known or no server at all, dashed when `likely`) and places them. `Report.protocol` (the HTTP version) lies on the ground halfway along the road into the browser, beside the cable on the viewer's side (`protocolSpot`): it moves away from the cable only when the machine behind the cable would cover more than half a character at either end (text length estimated from its character count). With a fork it follows the lower arm and dims with it; screen readers get it from an `sr-only` line. The tier with several servers nearest the browser splits into two arms that form an isometric rhombus between its neighbors: the first server above, the rest below, each dashed on its own, one packet per arm. A route with a fork ends on the upper level, so the browser sits in the top corner beside the upper arm. Any other shared tier stays one hop with stacked names. Headers don't tell the order of servers in one tier, so a button in the middle of the rhombus says so, and hovering an arm dims the other. `browser.ts` names the viewer's browser from `navigator.userAgentData` (browsers that report themselves as Chrome show as Chrome). Dia lists only Chromium among its brands, so when no brand matches, `detectBrowser()` (started in `main.tsx`) sends a message to Dia's built-in "Dia chat" extension (`cnmkapobonpnoikggfbonmdkknnglejo`) when the brands are only Chromium and the GREASE brand: only the "different message serialization format" error it answers with means Dia; any other outcome, including no answer in 500 ms, means Chromium. Its logo is the app icon in `assets/browsers/dia.png`. The order is by role, not measured. `ScanTime` is the duration in the bottom right corner; its `Popover` plots `Report.timings` as a waterfall (`timeline.ts`). `MoreMenu` (Base UI `Menu`, the `…` button) copies the report as Markdown (`markdown.ts`) or the popup as a PNG (`capture.ts`, `html-to-image`; elements with `data-capture-exclude` are left out, SVG shapes get their computed `fill` and `stroke` inlined because `html-to-image` skips them, `data-capture-expand` panels are opened and `data-capture-plain` loses its underline), switches the theme (`theme.ts`) and links to the GitHub repository. `body` has a minimum height so the menu always fits inside the popup. `style.css` holds the Tailwind `@theme` tokens (colors, `text-meta`/`label`/`body`/`title`) and their dark overrides. Dark mode keys off `data-theme="dark"` on `<html>` (set by `theme.ts` from the saved Auto/Light/Dark choice), not the media query, so use `dark:` rather than `prefers-color-scheme`.
- `assets/icon.svg`: the extension icon source. WXT picks up the PNGs in `public/icon/`; regenerate them after editing the SVG with `for s in 16 32 48 128; do magick -background none -density 1152 assets/icon.svg -resize ${s}x${s} -strip PNG32:public/icon/$s.png; done`.
- `scripts/hero/`: parts of the README hero. `browser-frame.svg` is the Chrome skeleton (top-right corner of a window, drawn in canvas coordinates of the 1200×675 layout), `hero.html` lays out the brand, the frame with its fades and spotlight, the real StackLens icon on the action button and the built popup in an iframe scaled to fit the full report, and `stub.js` fakes the extension APIs with a ui.shadcn.com report. Edit these and run `pnpm hero` after the popup or the icon changes.
- `lib/logos.ts`: maps finding ids to logos from `@thesvg/icons` (bundled, light/dark variants). Add an entry when you add a detector whose logo exists on thesvg.org. Logos theSVG lacks go in `assets/logos/<id>.svg` (or a trimmed 128px square `.png`), with an optional `<id>.dark.svg|png`; `import.meta.glob` inlines them, so `scripts/logo-sheet.ts` loads `lib/logos.ts` through Vite's `runnerImport`. Strip `prefers-color-scheme` styles from downloaded SVGs (the popup theme is not the OS theme) and clear opaque backgrounds unless the logo is a tile; give square tiles rounded corners (a radius of 22% of the side, 28px at 128px). Use theSVG whenever it has the brand's icon (not just a wordmark), and never store one image twice: `SAME_LOGO` points an id at another id of the same brand. `STAND_INS` lists ids that borrow a related logo (maker, platform) until their own turns up; replace an entry there when a real logo is found. Ids with none of these fall back to a monogram. Logos with dark fills go in `INVERT_ON_DARK`; wordmarks that can't be read at 14px go in `BRAND_MARK`.
- `lib/links.ts`: maps finding ids to the official site (GitHub when there is none); the popup links the top layer's name, layer plate names and library chips there (`components/FindingLink.tsx`, whose links share one Base UI `PreviewCard`, `EvidenceCard`, that shows the finding's evidence on hover and switches between links without the opening delay; `entrypoints/popup/lib/evidence.ts` turns evidence into text for it and for the Markdown copy). One link per id, not per mode.

## Adding a detector

Add an object to the matching file in `lib/detect/definitions/` (and a logo entry in `lib/logos.ts` and a homepage in `lib/links.ts`). Frameworks take a `role`, libraries a `category`, servers a `tier` (`cdn`, `proxy`, `platform` or `server`; keep the file in that order, it is the display order).

```ts
{
  id: "htmx",
  name: "htmx",
  role: "runtime",
  version: [{ global: "htmx.version" }],
},
{
  id: "radix",
  name: "Radix UI",
  category: "components",
  signals: [{ idPrefix: "radix-" }, { attribute: /^data-radix-/ }],
  modes: () => [document.querySelector(".radix-themes") ? "Radix Themes" : "Primitives"],
},
```

Rules:

- A definition matches when any `signals` entry hits or any `version` source resolves.
- A resolved `version` source counts as proof (`"certain"`). The first one that resolves wins.
- `likely: true` marks a heuristic signal. A match backed only by heuristic signals is `"likely"`.
- A signal can carry `mode` (added when it hits) and `version` (a fallback such as `"5.x"`, used only when no version source resolves).
- Signal types: `global`, `selector`, `attribute`, `className` (+`min`), `idPrefix`, `cssVar` (+`on: "body"`), `meta` + `pattern`, `windowKey`, `script` (a `<script src>` or fetched script URL; as a version source its first capture group), `header` (+`pattern`; a response header of the page, as a version source its first capture group), `context` (React context value predicate). The escape hatch is `when: (ctx) => ...`. `context` and `when` signals need a `label` saying what was found ("React context holding a QueryClient"); the hover card shows it as the evidence.
- Evidence from a `header` keeps exactly the text its `pattern` matched, or only the name without a pattern. End patterns before request ids, node names and edge locations (use a lookahead), because the report can be copied and shared. Use the same pattern for the signal and the version so they merge into one line.
- A version source that is a function is written `{ label, read: (ctx) => ... }`, with the label naming where the version comes from. `globalVersion(path)` is a `global` source that accepts only full version strings.
- `when` on the definition is a precondition, e.g. `when: (ctx) => ctx.has("preact")`. `ctx.has()` only sees definitions listed earlier in `definitions/index.ts`.
- Wrap work shared by several definitions in `derive((ctx) => ...)` so it runs once per scan (see `vueRuntime`, `routerContexts`).
- Keep `lib/detect` free of popup imports (logos, React UI): `detector.js` is injected into every inspected page.

## Conventions

- UI text is English. Mode strings in detectors are shown in the UI, so keep them short and in English.
- No debug strings in findings; collect only what the popup displays. Evidence stays structured and short (no page text, no query strings) and is rendered by the popup.
- Framework `role`: `meta` (meta-framework) > `router` > `runtime`. The popup sorts layers in that order.
- Prefer verified runtime signals (globals, attributes, context shapes) over class-name heuristics. Mark heuristic signals `likely: true`.
- Detector code should not throw on odd pages: use `readProp` and guard `typeof` checks (the engine still catches per definition).
- Popup styling is Tailwind utilities only. Use the theme tokens (`bg-bg-subtle`, `text-fg-muted`, `border-line`, ...) instead of raw colors, and keep class names literal (pick from a map rather than building `dot-${x}`) so Tailwind can find them. Tailwind only scans `entrypoints/popup/`. Merge conditional or passed-in classes with `cn()` from `entrypoints/popup/lib/cn.ts` (the `cn` package extended with the custom `text-*` sizes), not template strings; add a size there when you add one to `@theme`.
- Keep the popup's logo sizes and backgrounds in sync with `scripts/logo-sheet.ts`.
- No comments that restate the code.

## Testing

Unit tests use Vitest with happy-dom and WXT's `WxtVitest` plugin (`vitest.config.ts`), so `browser` is the in-memory `fakeBrowser` and `@/` imports resolve. Test files sit next to the code as `*.test.ts`; shared helpers live in `test/`:

- `test/setup.ts` resets `fakeBrowser`, the document and `localStorage` between tests. Mocks and `vi.stubGlobal` page globals are restored automatically.
- `test/context.ts`: `createContext()` builds a `DetectContext` from the current document; `runAll(definitions)` runs definitions and returns the `Collector`.
- `test/react-fiber.ts` builds fake fiber trees (`renderTree`, `provider`, `component`) and the FiberRoot shapes of React 18, 19 and legacy roots.
- `test/fetch.ts` stubs `fetch` per URL (`stubFetch`, `htmlResponse`, `neverResolves` for timeouts).
- `test/report.ts` builds `Report` and finding fixtures for popup tests.

When you add or change a detector, add a test that builds the page evidence (DOM, `vi.stubGlobal` globals, fiber tree) and checks the finding. happy-dom does not implement `@property` / `@layer` rules or the resource timing buffer, and `runtime.getManifest` / `scripting` must be mocked on `fakeBrowser`. `lib/registry.test.ts` fails when a detector id is duplicated or has no homepage in `lib/links.ts`.

CI (`.github/workflows/ci.yml`) runs lint, typecheck, tests with coverage and the build on pushes to `main` and on pull requests. Pushing a `v*` tag runs the same checks, then `release.yml` zips the extension and creates a GitHub release with generated notes. Before tagging, add the version's section to `CHANGELOG.md` (user-facing changes only). The tag must match the `package.json` version, which becomes the manifest version (`git tag v0.2.0 && git push origin v0.2.0`). Tags with a `-` suffix (`v0.2.0-beta.1`) are published as prereleases. The extension is published on the [Chrome Web Store](https://chromewebstore.google.com/detail/stacklens/ccbmgafbnpliniikodhojfdkgpcbekhp); upload the release zip in the Developer Dashboard by hand. Store listing screenshots live in `.github/assets/store/`.

Unit tests can't replace real pages. To check detection on a real site, open it with agent-browser and evaluate the built `.output/chrome-mv3/detector.js` in the page (wrap it in `Promise.resolve(...)` and print `JSON.stringify` of the result). Sites to compare: linear.app/login (React Router Data mode), reactrouter.com (Framework mode), ui.shadcn.com (Next.js App Router + Tailwind 4 + Radix), nuxt.com, svelte.dev, angular.dev, astro.build, tanstack.com.

After touching `lib/logos.ts`, run `pnpm logos` and look at the result:

- `page-N.png`: 24 cards per image, sized to be read without downscaling.
  - Each card shows the light and the dark popup background.
  - On each background: the 60px stage tile (36px logo), a layer plate and a library chip (14px logos), rendered the same way the popup renders them.
  - `%` is the share of logo pixels that stand out from the background. Red cards are below 20%.
- `sheet.html`: every card on one page, for people to open in a browser. `?page=N` shows one page.
- stdout: ids without a logo, logo ids with no matching definition, and the low-contrast cards.
- A low score can be a false alarm. Next.js scores low on dark because its black disc disappears, but the white N stays readable. Check the image before changing anything.

## Known gaps

- React version is exact only when React DevTools is installed; otherwise it's inferred from the FiberRoot shape (`18` / `19+`).
- tanstack.com reports TanStack Redact instead of React: it runs on `@tanstack/redact`, a React-compatible runtime with its own fibers and none of the `__reactFiber$` / `__reactContainer$` expandos StackLens walks, so detectors that read the fiber tree (React contexts, component and prop names) find nothing on such pages. Redact is found by the `Symbol.for("@tanstack/redact.ReactSharedInternals")` key it sets on `window`. It shows no version, because the page exposes only the React version Redact imitates (its dev builds register that with React DevTools, so `rendererVersion` skips them). The rendering popover still says "React hydration markers": Redact's server writes the same markers, and the symbol doesn't tell whether the server ran Redact or React (Next.js and Vinext keep React there).
- Some detectors have no theSVG logo and fall back to a monogram; `pnpm logos` lists them. Starlight uses the Astro logo and GitHub Pages the GitHub logo (theSVG only has their wordmarks), SvelteKit the Svelte logo (theSVG's SvelteKit icon is a wordmark).
- Fresh and Stimulus have low contrast on the light background (yellow / mint brand colors).
- Chart and map libraries are found only in the top document; demos rendered inside iframes (e.g. highcharts.com/demo, echarts.apache.org/examples) show nothing.
- Marko 6 is detected from its default runtime id (`window.M` + `<!--M_` comments); a custom `runtimeId` or Marko 5 without `data-marko` attributes is missed.
- Rspack is told apart from webpack by its `rspackChunk*` global (2.x default) or the `__webpack_require__.ruid` runtime (1.x default). An Rspack 2 build that sets `chunkLoadingGlobal: "webpackChunk…"` reads as webpack, and ESM output (e.g. rspack.rs) leaves no global at all. A runtime with a public path on a separate domain can show up as likely when it is the only available evidence, including for sites that serve their own bundles from a separate CDN. Recognized widget runtimes show a `Widget` label when the page has no identified runtime of its own.
- Analytics bundled from npm leave no script URL; they are found only by a global they expose (Amplitude's browser SDK exposes none unless loaded from its CDN snippet). Segment's npm package is still found when it downloads plugin bundles from `cdn.segment.com`. `gtag.js` also fills `google_tag_manager`, so Google Tag Manager needs a `GTM-` container id or `gtm.js`, and `clarity` alone (Microsoft Advertising sets it up for UET) only counts as likely. Script URLs come partly from the resource timing buffer (250 entries by default), so on heavy pages a late script can be missed and only its global finds it.
- Third-party embeds ship their own bundlers and Preact. `WIDGET_CHUNKS` and `WIDGET_PARCEL_RUNTIMES` (`definitions/build.ts`) and `widgets.ts` list the ones seen on real sites; an unlisted embed still reads as the page's own. Clearbit's forms take the plain `parcelRequire` global, so a Parcel 1 site of its own that also loads them reads as `Widget`.
- Remix 3 is found by the `<!-- rmx:h: -->` / `<!-- rmx:f: -->` comments. Its server writes them, and the client adds only the `rmx:f` pair of a `<Frame>` it renders itself, so a client-only app without frames shows nothing.
- Headless CMSs (Contentful, Sanity, DatoCMS, ...) are not detected: they show up only as asset hosts.
- Shopify is detected on Liquid storefronts (`Shopify.shop`) and Hydrogen (`powered-by` header, Oxygen assets). Custom headless storefronts that only call the Storefront API (e.g. gymshark.com on Next.js) show no Shopify trace.
- OpenUI5 is recognized only from its own CDN hosts; a self-hosted `sap-ui-core.js` cannot be told apart from SAPUI5. Polymer 3 ES modules and Riot bundled into an app leave no global; Riot is then found only through the `riot-component` symbol on mounted elements. RedwoodSDK (the non-React-Router successor) is not detected as RedwoodJS.
- The HTTP version describes only the connection from the browser to the nearest server (usually the CDN), not the origin. It is left out when the document came from the HTTP cache or a service worker answered without the network, because `nextHopProtocol` is empty then. It comes from the original navigation, while the servers come from a fresh request, so after client-side navigation the two can describe different requests; through an explicit HTTP proxy it names the protocol to the proxy.
- Servers are only what the response headers name. An origin behind a CDN stays hidden unless its platform adds a header of its own, and many sites (apple.com, en.wikipedia.org) name nothing, so an empty list means unknown. Headers prove a vendor is somewhere in the response chain, not the order: a host can pass an upstream's `cf-ray` through (resend.com/docs on Vercel), so `cf-ray` alone is `likely`. Varnish is likely with only `x-varnish` and certain with a version in `Via`. Cloudflare Workers/Pages can't be told from its proxy. Responses from a service worker or the HTTP cache can carry missing or old headers.
- nuqs takes its version from `history.nuqs` (2.3+) or `history.__nuqs_patched` (1.x), which only the adapters that patch `history` write (Next.js App Router, React, React Router, Remix). Sites on the Pages Router or TanStack Router adapters, on 2.0–2.2 (which never write it) or on 2.3.0–2.8.1 (which shipped the `0.0.0-inject-version-here` placeholder, as nuqs.dev's own build still does) show nuqs without a version. Without `history.nuqs`, nuqs is found by its adapter context; the bare `{ useAdapter }` value of 2.0–2.3 is only `likely`. `window.__NuqsAdapterContext` is set unconditionally only in recent 2.x; older builds set it only with debug logging on.
- Popper bundled into an app leaves no global. Popper 2 is then found only from the `data-popper-*` attributes it writes while a tooltip or menu is open (Bootstrap 5, Element Plus). Popper 1's `x-placement` (Bootstrap 4) is `likely` without a version, because Element UI's Popper 0.x fork writes it too. Tippy.js renames the attributes to its own `data-placement`, so a bundled Tippy shows no Popper.
- Dia is recognized only because messages to its built-in chat extension fail with a serialization error. If Dia drops that extension or its serialization setting, or Chromium changes the check, Dia silently shows as Chromium again.
- Detectors that rely on a script URL alone (Enyo, Sencha Touch, Socket.IO's `/socket.io/socket.io.js`, Strapdown, Ajax.NET Professional) are `likely`. A version source that resolves makes a match `certain`, so never give a loose `script` pattern a version capture.
