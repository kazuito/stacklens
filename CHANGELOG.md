# Changelog

Notable changes to StackLens. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.2] - 2026-12-12

### Added

- **Served by.** See which CDN, hosting platform and web server the page's response headers identify. Hover a provider to see the matching header. The same findings appear in Markdown exports.
- New detectors for Forem, Lodash, Monaco Editor, Recharts, Sonner and Vaul, plus more consent, analytics, advertising and support tools.

### Changed

- Framework stacks prioritize the framework's own runtime among runtime layers. The popup shows HTML, CSS and JavaScript when it finds no framework.
- The rendering badge stacks SSR and SSG when the page's HTML confirms server rendering but leaves the timing uncertain.
- StackLens recognizes more shadcn/ui setups built with React Aria and can find Google Analytics from queued configuration or collection requests.

### Fixed

- Next.js App Router pages with an RSC payload and `Cache-Control: no-store` are classified as SSR when there is no prerendering signal.
- Sonner and Recharts no longer trigger React Aria and Redux detections through their own compatibility markers and internal stores.
- More third-party widget bundles are distinguished from the page's own bundler.

## [0.1.1] - 2026-12-10

### Added

- **See why something was detected.** Hover a framework or library to see the evidence behind it: the matched global, attribute, class, script and so on, and where the version came from. Copy as Markdown includes it too.
- **SSR and SSG told apart.** The rendering badge says SSR or SSG when the page gives a decisive signal, and opens a popover with the reasons, including when a page may be ISR.
- **95 more detectors**, for 229 in total:
  - Site platforms such as Drupal, Adobe Experience Manager and Salesforce B2C Commerce
  - Long-tail and legacy frameworks and libraries such as Knockout.js, Elm, Mithril.js, Ext JS and RequireJS
  - Carousels and media players such as Slick, Splide and hls.js
  - Analytics, ads, consent and monitoring tools such as Adobe Analytics, Optimizely, OneTrust and Datadog RUM
- **Widget label** for frameworks and bundlers that only power a recognized embedded widget, not the page itself.
- **Scan timeline.** Hover the scan time to see where it went.
- The logos on the "This page can't be inspected" screen can be dragged around.

### Changed

- Server or client rendering is judged from the framework's own config, hydration markers and how much of the visible text was in the initial HTML, instead of only the length of the initial text.
- If the page is still loading or nothing was found, StackLens shows the first result and scans once more.
- Bootstrap, including older versions, is also recognized from its stylesheet header and jQuery plugins.

### Fixed

- CSS Modules no longer shows up because of a single lookalike class name or numbered classes from SVG exports.
- Bundlers brought in by third-party scripts are mistaken for the page's own less often.
- The React version is no longer taken from React DevTools when the page runs several React versions.

## [0.1.0] - 2026-12-09

First release.

- **Frameworks, layer by layer.** Meta-frameworks, routers and runtimes with their version and mode, such as Next.js with the App Router on top of React.
- **Libraries at a glance.** Styling, components, state, animation, graphics, build tools and analytics, each linked to its official site.
- **Rendering.** Tells server-rendered pages from client-rendered ones using the initial HTML.
- **Share it.** Copy the report as Markdown or the popup as an image.
- **Light and dark themes**, following the system or set by hand.
- **Private by design.** Runs only when you open the popup, with nothing but the `activeTab` and `scripting` permissions. Nothing leaves your browser.

[0.1.2]: https://github.com/kazuito/stacklens/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/kazuito/stacklens/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/kazuito/stacklens/releases/tag/v0.1.0
