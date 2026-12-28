# Changelog

Notable changes to StackLens. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- More than 30 video and audio detectors:
  - Players such as Vidstack, Media Chrome, Mux Player, Brightcove, Bitmovin, Flowplayer, Wistia and React Player
  - Streaming libraries such as dash.js, flv.js and mpegts.js
  - Audio libraries such as Tone.js, wavesurfer.js and SoundManager 2
  - Player SDKs from YouTube, Vimeo, Google Cast and Google IMA
- StackLens now detects Video.js 10.

### Changed

- The popup opens faster after you click the icon, and results show up sooner.
- StackLens finds Video.js, Plyr and hls.js on more pages, including sites that bundle them.

## [0.1.5] - 2026-12-27

### Added

- StackLens now detects UI SDK, Rune, Fumadocs and HeroUI 3.
- StackLens can also recognize shadcn/ui components built with UI SDK.

### Changed

- Library chips show shorter versions, such as `3.0-β`. Hover over a chip to see the full version.
- More libraries have logos, and several icons are easier to see at small sizes. Netlify now uses its latest logo.

### Fixed

- Solid detection now covers more pages that render entirely in the browser.
- StackLens no longer mistakes HeroUI’s own components for shadcn/ui.
- Motion remains detectable after its last component disappears on sites using Motion 11.12 or later.
- Copy as image still works when an image fails to load.

## [0.1.4] - 2026-12-17

### Added

- **More than 200 new detectors**, most of them with logos:
  - Site platforms, static site generators and online stores such as Joomla, Ghost, Hugo, MkDocs, Magento and PrestaShop
  - Frameworks and runtimes such as Flutter, Blazor, Vaadin, Leptos and Streamlit
  - Charts, maps, editors, galleries and utilities such as Plotly.js, OpenLayers, Mermaid, CKEditor, Video.js and Axios
  - UI kits, icons and fonts such as Angular Material, UIkit, Shoelace, HeroUI and Google Fonts
  - Ads, consent, chat, sign-in and payment services such as Google Ads, Didomi, Zendesk, Clerk and Stripe.js
  - Web servers, hosting and proxies such as Kestrel, Uvicorn, WordPress VIP and Kong
- **Application runtimes in Served by.** Express, ASP.NET, Apache Tomcat and others get their own step behind the web server.

### Changed

- The theme choice in the `…` menu is now a submenu.
- The "3D icon" option is now called "3D logo". Your setting is kept.

### Fixed

- Element UI on Vue 2 is no longer reported as Element Plus.
- Shopify is also found from its response header.
- Pages with several generator tags are identified correctly, and WordPress plugins no longer show up as the site's generator.
- More bundlers that belong to embedded widgets are labeled `Widget`.

## [0.1.3] - 2026-12-16

### Added

- **Share image.** The bottom of the popup shows the page's share image with its icon, title and description.
- **HTTP version.** Served by shows the HTTP version the page was loaded over, and Copy as Markdown lists it.
- **3D logo.** Turn it on in the `…` menu to show the top framework's logo as a piece of matte metal you can grab and spin. It's off by default.
- New detectors:
  - MediaWiki, HubSpot CMS, Remix 3 and TanStack Redact
  - nuqs, Popper, hCaptcha, Sift and Transcend Consent
  - Marketing tags such as OpenAI Ads Pixel, AdRoll, VWO and Clearbit
  - Hosting platforms, proxies and web servers such as Framer, Squarespace, Wix, Webflow, Read the Docs, Varnish and Granian
- Logos for about 100 detectors that showed only a letter, and cleaner versions of many others.

### Changed

- Served by appears on every web page, with an unknown origin when the headers name no server. Proxies have their own step, and several providers of the same kind are drawn as parallel paths.
- Analytics tools collapse into a `+N` pill at the end of the libraries.
- Rescanning keeps the previous result on screen instead of flashing the loading state.
- Layers are drawn as stacked plates with rounded corners and shadows.
- Dia is shown as the browser instead of Chromium.

### Fixed

- Segment and LogRocket are found from more of their script URLs.
- More bundlers and Preact copies that belong to embedded widgets are labeled `Widget`.
- The evidence card no longer jumps to the other side when "Show more" makes it taller.
- Hovering the bottom edge of a machine in Served by no longer flickers.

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

[0.1.5]: https://github.com/kazuito/stacklens/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/kazuito/stacklens/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/kazuito/stacklens/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/kazuito/stacklens/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/kazuito/stacklens/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/kazuito/stacklens/releases/tag/v0.1.0
