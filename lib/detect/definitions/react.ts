// biome-ignore-all lint/suspicious/noExplicitAny: page globals and React internals are untyped by nature

import { WIDGET_MODE } from "../../types";
import { type Definition, type DetectContext, derive } from "../definition";
import { hasComment, readProp, win } from "../page";

const REDACT_PACKAGE = "@tanstack/redact";
const REDACT_INTERNALS = Symbol.for(`${REDACT_PACKAGE}.ReactSharedInternals`);

/** Redact's dev builds register with React DevTools under the React version they imitate. */
function rendererVersion(): string | undefined {
  const renderers: Map<number, any> | undefined = win.__REACT_DEVTOOLS_GLOBAL_HOOK__?.renderers;
  if (!renderers?.values) return undefined;
  const versions = new Set(
    [...renderers.values()]
      .filter((renderer) => renderer?.rendererPackageName !== REDACT_PACKAGE)
      .map((renderer) => renderer?.version)
      .filter((version): version is string => typeof version === "string"),
  );
  return versions.size === 1 ? versions.values().next().value : undefined;
}

const rootGeneration = derive((ctx): { label: string; version?: string } | null => {
  const fiberRoot = ctx.tree?.roots[0]?.stateNode;
  if (!fiberRoot) return null;
  if (fiberRoot.tag === 0) return { label: "Legacy root (ReactDOM.render)" };
  if ("onUncaughtError" in fiberRoot) return { label: "createRoot / hydrateRoot", version: "19+" };
  if ("onRecoverableError" in fiberRoot)
    return { label: "createRoot / hydrateRoot", version: "18" };
  return { label: "Concurrent root" };
});

interface RouterContexts {
  dataRouter: any;
  navigation: any;
  tanstackRouter: any;
}

const routerContexts = derive((ctx): RouterContexts => {
  const found: RouterContexts = { dataRouter: null, navigation: null, tanstackRouter: null };
  for (const value of ctx.tree?.contextValues ?? []) {
    const candidate = value as any;
    if (!candidate || typeof candidate !== "object") continue;
    if (
      !found.dataRouter &&
      typeof candidate.router?.navigate === "function" &&
      Array.isArray(candidate.router?.routes)
    ) {
      found.dataRouter = candidate.router;
    }
    if (
      !found.navigation &&
      candidate.navigator &&
      typeof candidate.navigator.createHref === "function" &&
      "basename" in candidate
    ) {
      found.navigation = candidate;
    }
    if (!found.tanstackRouter && candidate.routeTree && candidate.routesById) {
      found.tanstackRouter = candidate;
    }
  }
  return found;
});

function countRoutes(routes: any[]): { total: number; lazy: number } {
  let total = 0;
  let lazy = 0;
  const stack = [...routes];
  while (stack.length) {
    const route = stack.pop();
    total++;
    if (route?.lazy) lazy++;
    if (Array.isArray(route?.children)) stack.push(...route.children);
  }
  return { total, lazy };
}

function nextModes(ctx: DetectContext): string[] {
  const nextData = win.__NEXT_DATA__;
  const modes: string[] = [];
  if (isAppRouter()) modes.push("App Router");
  if (nextData) {
    modes.push("Pages Router");
    if (nextData.nextExport) modes.push("Static export");
    else if (nextData.gssp) modes.push("getServerSideProps (SSR)");
    else if (nextData.gsp) modes.push("getStaticProps (SSG)");
    else if (nextData.gip) modes.push("getInitialProps");
    else if (nextData.autoExport) modes.push("Automatic static optimization");
    if (nextData.isFallback) modes.push("Fallback page");
  }
  if (ctx.headers?.get("x-nextjs-prerender")) modes.push("Prerendered");
  return modes;
}

function isAppRouter(): boolean {
  return Array.isArray(win.__next_f) || readProp(win, "next.appDir") === true;
}

function reactRouterModes(ctx: DetectContext): string[] {
  const frameworkContext = win.__reactRouterContext;
  const contexts = routerContexts(ctx);
  const modes: string[] = [];
  if (frameworkContext) {
    modes.push("Framework mode");
    if (frameworkContext.isSpaMode === true) modes.push("SPA (ssr: false)");
    else if (frameworkContext.ssr === false) modes.push("Prerender (ssr: false)");
    else modes.push("SSR");
  } else if (contexts.dataRouter) {
    modes.push("Data mode");
  } else if (contexts.navigation) {
    modes.push("Declarative mode");
  }

  const router = contexts.dataRouter ?? win.__reactRouterDataRouter;
  if (Array.isArray(router?.routes)) {
    const { total, lazy } = countRoutes(router.routes);
    modes.push(lazy > 0 ? `${total} routes (${lazy} lazy)` : `${total} routes`);
  }
  return modes;
}

function tanstackRoutes(ctx: DetectContext): string | null {
  const router = routerContexts(ctx).tanstackRouter ?? win.__TSR_ROUTER__;
  const count = router?.routesById ? Object.keys(router.routesById).length : 0;
  return count ? `${count} routes` : null;
}

const tanstackSsr = () => win.$_TSR ?? win.__TSR_SSR__;

export const reactDefinitions: Definition[] = [
  {
    id: "react",
    name: "React",
    role: "runtime",
    signals: [
      {
        when: (ctx) => ctx.snapshot.expandos.has("__reactFiber$"),
        label: "React fibers on DOM elements (__reactFiber$)",
      },
      { when: (ctx) => ctx.tree, label: "React root container" },
      { selector: "[data-reactroot]", likely: true, version: "≤17" },
    ],
    version: [
      { label: "React DevTools renderer", read: rendererVersion },
      { global: "React.version" },
      { label: "Shape of the React root", read: (ctx) => rootGeneration(ctx)?.version },
    ],
    modes: (ctx) => [
      ctx.tree?.widgetOnly && WIDGET_MODE,
      rootGeneration(ctx)?.label,
      ctx.tree && ctx.tree.roots.length > 1 && `${ctx.tree.roots.length} roots`,
    ],
  },
  {
    id: "tanstack-redact",
    name: "TanStack Redact",
    role: "runtime",
    signals: [
      {
        when: () => win[REDACT_INTERNALS],
        label: "Redact's shared internals on window (@tanstack/redact symbol)",
      },
    ],
  },
  {
    id: "next",
    name: "Next.js",
    role: "meta",
    signals: [
      { global: "__NEXT_DATA__" },
      { when: isAppRouter, label: "App Router flight data (self.__next_f)" },
    ],
    version: [{ global: "next.version" }],
    modes: nextModes,
  },
  {
    id: "remix",
    name: "Remix",
    role: "meta",
    signals: [
      { global: "__remixContext" },
      { global: "__remixRouteModules" },
      { global: "__remixRouter" },
      {
        when: () => hasComment(/^\s*rmx:[hf]:/),
        label: "Remix 3 comment markers (<!-- rmx:h: --> / <!-- rmx:f: -->)",
        version: "3",
      },
    ],
    modes: () => [win.__remixContext && (win.__remixContext.isSpaMode ? "SPA mode" : "SSR")],
  },
  {
    id: "react-router",
    name: "React Router",
    role: () => (win.__reactRouterContext ? "meta" : "router"),
    signals: [
      { global: "__reactRouterContext" },
      { when: (ctx) => routerContexts(ctx).dataRouter, label: "React Router data router context" },
      { when: (ctx) => routerContexts(ctx).navigation, label: "React Router navigation context" },
    ],
    version: [{ global: "__reactRouterVersion" }],
    modes: reactRouterModes,
  },
  {
    id: "tanstack-start",
    name: "TanStack Start",
    role: "meta",
    signals: [
      { global: "__TSS_START_OPTIONS__" },
      { when: tanstackSsr, label: "TanStack SSR data (window.$_TSR)", likely: true },
    ],
    modes: (ctx) => [tanstackSsr() && "SSR", tanstackRoutes(ctx)],
  },
  {
    id: "tanstack-router",
    name: "TanStack Router",
    role: "router",
    when: (ctx) => !ctx.has("tanstack-start"),
    signals: [
      { when: (ctx) => routerContexts(ctx).tanstackRouter, label: "TanStack Router context" },
      { global: "__TSR_ROUTER__" },
    ],
    modes: (ctx) => [tanstackRoutes(ctx)],
  },
  {
    id: "gatsby",
    name: "Gatsby",
    role: "meta",
    signals: [
      { global: "___gatsby" },
      { selector: "#___gatsby" },
      { selector: "style#gatsby-inlined-css" },
    ],
    version: [{ meta: "generator", pattern: /^Gatsby ([\d.]+(?:-[\w.]+)?)/ }],
  },
];
