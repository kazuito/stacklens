---

name: stacklens-dev
description: How to develop and verify StackLens, this repo's Chrome extension that detects a page's frontend stack. Bundles scripts that screenshot the built popup (light/dark, hover cards, menus, real or custom reports) into side-by-side sheets, and that run the built detector on live sites and diff the results. Use it for any StackLens work beyond a trivial text edit - changing popup UI, styling, copy or hover cards; adding or fixing a detector, logo or version source; investigating a wrong or missing detection or an SSR/CSR/SSG verdict; surveying real sites; comparing design variants; or preparing a release or Chrome Web Store listing - even if the user only pastes a popup screenshot or says "これ直して", "見た目を確認して" or "実サイトで検証して".
---

# StackLens development

`AGENTS.md` at the repo root is the source of truth for architecture, detector syntax, conventions and known gaps. Read it if it isn't already in context. This skill covers what it doesn't: how to verify a change, and what the maintainer expects.

## Pick the verification that matches the change

Unit tests run in happy-dom, which has no layout and no real pages. They can't show that a card is too wide or that a regex matches BEM class names on a news site, and those are the bugs that actually reach the maintainer.

| Changed                                   | Verify with                                                                                               |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Anything                                  | `pnpm typecheck && pnpm lint && pnpm test && pnpm build`                                                  |
| `entrypoints/popup/`                      | `popup-shots.mjs`, then look at the images                                                                |
| `lib/detect/`                             | a unit test, plus `detect-sites.mjs` on a site that has it and some that don't                            |
| `lib/logos.ts`                            | `pnpm logos`, then look at the cards for the ids you touched                                              |
| `Report`, `Evidence` or a finding's shape | all of the above, and update `scripts/hero/stub.js` and `test/report.ts`, which hold hand-written reports |
| Popup look or icon, once approved         | offer `pnpm hero`; it overwrites the README image                                                         |

Both scripts below build first (`--no-build` skips it), need the `agent-browser` CLI, and write to the gitignored `.output/`. `--help` lists every option. Run them from the repo root.

## See the popup

```sh
node .claude/skills/stacklens-dev/scripts/popup-shots.mjs default "hover:Turbopack" "click:Prerendered" "hover:Tailwind CSS > click:Show 3 more"
```

Each argument is one shot: steps joined by `>` with a space on each side, targeting links and buttons by visible text or aria-label. A wrong target prints the available names. Every shot is taken in light and dark, and with two or more images the script tiles them with `gridity` and prints the sheet paths. Read the sheets, not the individual PNGs; open a single PNG only to check fine detail.

The script serves the real build with a stubbed `chrome` API and sizes the viewport to the content (360px wide, up to 600px tall) the way Chrome does. That height matters: hover cards flip above their trigger when a short popup leaves no room below, which a tall viewport hides.

**Choose the data to stress the change.** The default report (ui.shadcn.com, from `scripts/hero/stub.js`) is tidy. Pass `--report <file>` with:

- a real page's report saved by `detect-sites.mjs`, ideally the site in the user's screenshot
- an edited copy for the extremes: one short evidence item, 3 versus 4 items, a very long script URL or selector, no libraries, a `likely` finding
- `{"url": "chrome://extensions"}` for the error screen

**Before and after:** shoot into `--out .output/popup-shots/before` before editing, into `after` afterwards, then pair them:

```sh
cd .output/popup-shots && gridity render before/default-dark.png after/default-dark.png --cols 2 --output compare
```

**Design variants:** when asked for several ideas, render each in the real popup with real text rather than describing them, and put them on one labeled sheet so the user can answer with a name. Include the extreme values: a ring that looks good at 50% may be a plain circle at 0% and 100%. Remove the losing variants' code after the choice.

`--serve` keeps the stubbed popup running and prints its URL, for poking at it with agent-browser.

## Check detection on real sites

`/stacklens 20 sites field-study shopify related sites` starts a field study of 20 distinct Shopify-related public sites. Accept the count and topic in natural language, including Japanese. Use the provided URLs as the sample or as starting points according to the request. When count is omitted, use the size of an explicit URL list or default to 20 for a topic survey.

Follow [the field-study workflow](references/field-study.md) from candidate selection to final reporting. For a topic like Shopify, select candidates for their relevance and include plausible controls, such as related services, headless storefronts and sites using another platform. A site can qualify even when StackLens finds no Shopify signal. Research the public pages, collect independent evidence, implement confirmed corrections and `certain` additions within scope, and run the before/after verification. Honor explicit report-only or other narrower instructions.

```sh
node .claude/skills/stacklens-dev/scripts/detect-sites.mjs ui.shadcn.com nuxt.com https://linear.app/login   # one compact summary per site
node .claude/skills/stacklens-dev/scripts/detect-sites.mjs --evidence svelte.dev                             # why each finding matched
```

Reports are saved as JSON in `.output/reports/` (or `--out`). Check the printed title before trusting a result: "Just a moment..." or a captcha title means a bot wall, not a detection gap.

For a detector change, capture `--out .output/reports/before` first, then rerun with `--baseline .output/reports/before` to print only what changed. Include sites that should _not_ match, since a loose pattern shows up there.

For a survey of many sites, or to investigate a wrong or missing detection, read [references/field-study.md](references/field-study.md). It covers sampling, independent evidence with `--probe`, back-to-back checks on the same loaded page, and deciding which signatures to ship.

This evaluates the detector through DevTools, so it doesn't exercise extension permissions or injection. If you changed `lib/inspect.ts`, the manifest or `entrypoints/detector.ts`, say that the toolbar click still needs a manual check in Chrome: automation can't click the toolbar button, so `activeTab` is never granted.

## What the maintainer expects from the UI

These come from past feedback. Use them to judge your own screenshots before showing them.

- **Size to the content.** Fixed widths look wasteful around a one-line card. Use `w-max` with a maximum.
- **Show little, let the user expand.** Evidence lists of 4 or more start with 2 items; a list of 3 shows all 3, because hiding one item saves nothing.
- **Every sentence must add a fact.** Text that restates a badge or explains a concept is thin. "It may be ISR" was preferred to a description of ISR.
- **Be technically exact.** Claims about rendering get checked: ISR pages also regenerate on demand, not only on a timer, so wording must cover both. Don't claim more than the signal proves.
- **Emphasize with brightness, not weight.** Keywords use `text-fg` inside `text-fg-muted` text.
- **Keep what identifies a long value.** Shorten URLs in the middle so the file name survives.
- **Both themes must read well,** including colored marks and logos.

## Working agreements

- Commit or push only when asked. `ci` means commit your changes, `cia` commit everything, split by topic if useful. Neither means push. Otherwise finish with the change uncommitted and say so.
- Commit subjects are a plain imperative sentence about the effect ("Show why each framework and library was detected on hover"), with no `feat:` prefix.
- Other threads may work in the same checkout. Check `git status` before staging and leave out changes you didn't make, unless it's `cia`.
- Code should explain itself. Skip comments that restate it.
- When a question is only a question ("ISRでもSSGとでる？確認だけ"), answer it without editing.
- When the user asks to implement survey findings, add candidates that meet the study’s evidence threshold. For a report-only study, list candidates with their evidence.
- Update `AGENTS.md` in the same change when behavior, layout or a known gap it describes changes.

## Release and Chrome Web Store

Read [references/release.md](references/release.md) before tagging a version or writing store text. A listing was once rejected for naming too many frameworks.
