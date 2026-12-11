![The StackLens popup for ui.shadcn.com shows the Next.js App Router, React, detected libraries, and a route from Vercel to Chrome](.github/assets/hero.webp)

# StackLens

A Chrome extension that shows the frontend stack of any page the moment you open the popup.

Available on the **[Chrome Web Store](https://chromewebstore.google.com/detail/stacklens/ccbmgafbnpliniikodhojfdkgpcbekhp)**.

## Features

- **Frameworks, layer by layer.** Meta-frameworks, routers and runtimes with their version and mode, like Next.js App Router, React Router Framework mode or Nuxt.
- **Libraries at a glance.** Styling, components, state, animation, graphics, build tools and analytics.
- **Servers.** The CDN, hosting platform and web server named in the page's response headers, like Cloudflare, Vercel or nginx, drawn as a route to your browser.
- **Rendering.** Tells server-rendered pages from client-rendered ones using the initial HTML.
- **Private by design.** Runs only when you open the popup, with nothing but `activeTab` and `scripting`. Nothing leaves your browser.
- **Share it.** Copy the report as Markdown or the popup as an image.

![StackLens shows Nuxt, Vue and Vercel on nuxt.com in light mode, alongside React Router, React and Cloudflare on linear.app in dark mode](.github/assets/frameworks.webp)

## Install

Install StackLens from the [Chrome Web Store](https://chromewebstore.google.com/detail/stacklens/ccbmgafbnpliniikodhojfdkgpcbekhp).

To install a build from GitHub instead:

1. Download `stacklens-*-chrome.zip` from the [latest release](https://github.com/kazuito/stacklens/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and pick the unzipped folder.

## Develop

```sh
pnpm install    # also installs the lefthook git hooks
pnpm dev        # Chrome with the extension loaded and hot reload
pnpm build      # .output/chrome-mv3
pnpm test       # Vitest unit tests
```

Adding a detector is a few lines of declarative config. See [AGENTS.md](AGENTS.md) for the architecture and conventions.

## License

[MIT](LICENSE)
