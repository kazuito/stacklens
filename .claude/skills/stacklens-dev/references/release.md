# Release and Chrome Web Store

## GitHub release

`AGENTS.md` (Testing section) describes the tag workflow. In order:

1. Run all four checks and confirm the working tree is clean.
2. Set `version` in `package.json` to the tag's version; the release fails if they differ. Add the version's section and compare link to `CHANGELOG.md`, covering only what users notice. Commit both.
3. Push `main` and then the tag, only when the user has asked for a push. Pushing a `v*` tag publishes a GitHub release.
4. Check the CI and Release runs with `gh run list` and report their actual state. "Queued" is not "passed".

The maintainer uploads the release zip to the Developer Dashboard by hand.

## Store listing

- Plain text in English: the description field doesn't render Markdown.
- The summary comes from the manifest `description` (132 characters at most).
- **Don't list framework or library names.** The first submission was rejected for keyword spam (violation "Yellow Argon") because of bullets naming supported tools. Describe categories in sentences and give one example, such as Next.js with the App Router on top of React. Link to the GitHub repository for details.
- Permission claims must match the manifest, which asks only for `activeTab` and `scripting`. The detector re-fetches the page's own URL and stylesheets but sends nothing to a server of ours; keep privacy wording consistent with that.
- A new permission means a new justification text and another review, so raise it with the user before adding one.
- Screenshots are 1280×800, 24-bit PNG without alpha, in `.github/assets/store/`. The sources are 16:9: pad the solid black hero, crop the sides of gradient images so no seam shows.
