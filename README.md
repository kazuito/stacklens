<div align="center">
  <img src=".github/assets/hero.webp" alt="StackLens: see the frontend stack of any page the moment you open the popup. The popup in dark mode shows Next.js 16 App Router, React 19, Tailwind CSS 4, Radix UI and more on ui.shadcn.com">
  <p>
    <a href="https://github.com/kazuito/stacklens/releases/latest"><img src="https://img.shields.io/github/v/release/kazuito/stacklens?style=flat-square&color=000&label=release" alt="Latest release"></a>
    <a href="https://github.com/kazuito/stacklens/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/kazuito/stacklens/ci.yml?style=flat-square&color=000&label=ci" alt="CI"></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-000?style=flat-square" alt="MIT license"></a>
  </p>
</div>

<br>

## Features

- **Frameworks, layer by layer.** Meta-frameworks, routers and runtimes with their version and mode, like Next.js App Router, React Router Framework mode or Nuxt.
- **Libraries at a glance.** Styling, components, state, animation, graphics, build tools and analytics.
- **Rendering.** Tells server-rendered pages from client-rendered ones using the initial HTML.
- **Private by design.** Runs only when you open the popup, with nothing but `activeTab` and `scripting`. Nothing leaves your browser.
- **Share it.** Copy the report as Markdown or the popup as an image.

<img src=".github/assets/frameworks.webp" alt="StackLens on nuxt.com showing Nuxt 4, Vue Router and Vue 3.5 in light mode, and on linear.app showing React Router 8 in Data mode with React 19, TanStack Query and MobX in dark mode">

## Install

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
