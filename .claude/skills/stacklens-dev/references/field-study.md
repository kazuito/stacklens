# Field study on live sites

Use this workflow for a broad survey or a targeted investigation. For a targeted case, start with the reported URL and relevant control pages.

## Sample and capture a baseline

- For a random survey, define the candidate pool before looking at any detections. Mix relevant kinds of sites and expected stacks, shuffle with a recorded seed, and keep the ordered pool and replacement order. Use the next candidate when the requested page is blocked, parked, unrelated, or redirects to a page already sampled. Record exclusions and keep targeted controls separate from the sample.
- Record the revision, browser/profile, load and settle conditions, requested URL, final URL and title. Inspect the actual page identity before counting it. A consent wall, localized redirect, login prompt or challenge can change which stack you are measuring. Keep navigation failures separate from valid empty reports. Use public pages and the same browser conditions for both passes unless the task calls for a different state.
- Run the built detector and an independent probe in bounded parallel batches. Save the original detector before rebuilding so you can later compare both bundles on one document.

```sh
pnpm build
mkdir -p .output/reports/before
cp .output/chrome-mv3/detector.js .output/reports/before/detector.js
node .claude/skills/stacklens-dev/scripts/detect-sites.mjs --no-build --probe --out .output/reports/before <urls...>
```

The probe saves globals, script URLs, DOM expandos, markup and generator tags in `<site>.probe.json`. Read subsets with `jq` or `rg`. Its lists and the browser's resource buffer are capped. Capture the probe before either scan for targeted checks where the detector itself can mutate runtime state.

## Establish what the page actually uses

1. Compare findings and their structured evidence with the independent probe. Check missing matches, false positives, version and mode errors, and ownership of runtimes. A global that merely exists, a class name, or a product mention is a lead until you can explain its provenance.
2. Drill into relevant script URLs, DOM nodes, API shapes, and resource timing entries. Preserve the initiator and whether the URL came from a script element, a script request or another request. A distinctive protocol endpoint can corroborate a tracker, while a request to a vendor domain alone does not establish which SDK ran. Record origin and path and omit query strings, fragments, and page text from retained technical evidence. Cross-check minified bundle markers, the live runtime public path or a vendor's documented build pipeline where that can resolve the case. Use Context7 for documentation.
3. Separate presence from attribution. A widget can bring a second framework or bundler and a page can use its own CDN on a different domain. Inspect the runtime key, public path and associated assets before attributing it to the page. Separate server-produced HTML from request-time SSR or build-time generation. Report a subtype when framework configuration or another decisive signal supports it.
4. Decide what to implement. Prefer signatures tied to a specific tool or product, such as a dedicated CDN host plus SDK path, a distinct protocol marker, multiple characteristic API methods, or corroborating markup. Check lookalike paths on unrelated hosts and sibling products. For a high-confidence-only survey, add new definitions only when their real signals justify `certain`. Leave generic hashes, hidden or server-only dependencies, niche tools and rare configurations as observations when they do not justify a reliable detector. A capped probe or a missing request does not establish that the dependency is absent.

## Reproduce, fix and verify

- Turn each confirmed defect into a regression fixture, including a near-miss or a competing first-party runtime when the change affects attribution. Keep the source, collector evidence, confidence, role, version and modes aligned. Follow `AGENTS.md` for registration, links, logos and repository checks.
- Rebuild and rerun the same sample against the baseline. Explain differences by finding ID, evidence, confidence, version, mode or rendering verdict. Treat variation from consent, delayed scripts, locale, redirects and experiments as unresolved until you have inspected the corresponding evidence.

```sh
node .claude/skills/stacklens-dev/scripts/detect-sites.mjs --probe --baseline .output/reports/before --out .output/reports/after <same-urls...>
```

- For an unexpected or intermittent diff, keep one document loaded and run the saved baseline and the rebuilt bundle back to back in page context. Read the independent evidence immediately before the pair. Compare both full reports and record scan order. Retest after a fresh load if the order appears to affect the result. The bundled browser helper takes expressions through stdin; pass each built bundle as an expression and await its result. If a browser tool limits payload size, prefer stdin or its direct evaluation path. In tools that require staging source fragments, assemble and evaluate them synchronously in the page context when supported. An evaluation error or CSP block is a tooling failure to retry, not an empty scan.
- For the final report, keep the per-site first and second passes, targeted paired rescans, confirmed changes and evidence, and candidates that remain unverified. Label any targeted-only retest after a late edit. State what the sampled routes, browser and consent state allow you to claim. Keep reusable workflow guidance in the skill and survey-specific artifacts in `.output/`.

## Patterns behind past mistakes

| Pattern                                          | Example                                                                            | Approach                                                            |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Ordinary words look like hashes                  | `splide__toggle__pause` read as CSS Modules, `product-carousel.js` as a Vite chunk | Require a digit or capital in the hash part                         |
| Third-party widgets bring their own stack        | Klaviyo and FundraiseUp ship Rspack runtimes                                       | Check where the runtime loads from; a foreign one alone is `likely` |
| A site's own CDN is on another domain            | The Guardian (`guim.co.uk`), Cookpad (`cpcdn.com`)                                 | Don't treat every other domain as third party                       |
| Version globals hold junk or a sibling's version | jQuery `"concealed"`; lit-element is one major above Lit                           | Validate the string and read it from the package you name           |
| Prerelease suffix is dropped                     | VitePress `2.0.0-alpha.17` shown as `2.0.0`                                        | Keep the suffix in the version capture                              |
| A counter or flag is falsy but present           | `__mobxInstanceCount` is `0` with `isolateGlobalState`                             | Test the type, not truthiness                                       |
| ESM builds leave no global                       | Stimulus on basecamp.com                                                           | Fall back to attribute combinations, marked `likely`                |
| A vendor's script serves several products        | `gtag.js` with only `AW-` ids is Google Ads, not Analytics                         | Match the id or path that belongs to the product                    |
| A probe changes the page it measures             | webpack ignores a chunk id it has already seen                                     | Rescan must give the same result; use a fresh id per scan           |
