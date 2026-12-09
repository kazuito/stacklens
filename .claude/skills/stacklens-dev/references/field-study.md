# Field study: checking detection on real sites

Use this to survey many sites or to find out why one site is wrong.

## Procedure

1. **Pick sites for coverage, not count.** Mix stacks and kinds of site. Non-tech sites (news, retail, government, recipes) expose more false positives than framework homepages, because they carry old libraries, BEM class names and third-party widgets.
2. **Collect once.** Print the summaries and keep the raw data on disk:

   ```sh
   node .claude/skills/stacklens-dev/scripts/detect-sites.mjs --probe --out .output/reports/before <urls...>
   ```

   `<site>.probe.json` holds the page's own globals, script URLs, custom elements, DOM expandos, attributes and classes. It shares no code with the detector, so it can contradict it. It is a sample: lists are capped, and a missing entry isn't proof of absence.
3. **Compare the two for each site.** Query the probe files with `jq` or `rg` instead of reading them whole; they run to several thousand tokens each.
   - _Missed:_ a known global, attribute or script in the probe with no finding.
   - _False positive:_ a finding whose `--evidence` doesn't hold up. Look hardest at `likely` ones.
   - _Wrong version:_ compare with the library's own global or file banner.
4. **Confirm the cause on the page** with `agent-browser eval` before changing a definition. Some apparent gaps are correct: tanstack.com ships no react-dom, so no React is the right answer.
5. **Fix, add a unit test that rebuilds the evidence, and rerun every site** with `--baseline .output/reports/before` and a different `--out`. Explain each changed line. Sites change and A/B test between runs, so rerun a surprising diff before blaming the code.
6. **Report** the sites checked, what was fixed and why, what was correct after all, what stays unresolved, sites blocked by bot protection, and undetected tools worth adding. Suggest those; don't add them unasked. Record lasting limits under Known gaps in `AGENTS.md`.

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
