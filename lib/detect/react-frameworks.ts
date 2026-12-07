// biome-ignore-all lint/suspicious/noExplicitAny: page globals are untyped by nature

import type { Collector } from "./collector";
import { meta, readProp, win } from "./page";
import type { ReactTree } from "./react";

function detectNext(collector: Collector, headers: Headers | null) {
  const version: string | undefined = readProp(win, "next.version");
  const nextData = win.__NEXT_DATA__;
  const appRouter = Array.isArray(win.__next_f) || readProp(win, "next.appDir") === true;
  if (!version && !nextData && !appRouter) return;

  const modes: string[] = [];
  if (appRouter) modes.push("App Router");
  if (nextData) {
    modes.push("Pages Router");
    if (nextData.nextExport) modes.push("Static export");
    else if (nextData.gssp) modes.push("getServerSideProps (SSR)");
    else if (nextData.gsp) modes.push("getStaticProps (SSG)");
    else if (nextData.gip) modes.push("getInitialProps");
    else if (nextData.autoExport) modes.push("Automatic static optimization");
    if (nextData.isFallback) modes.push("Fallback page");
  }
  if (headers?.get("x-nextjs-prerender")) modes.push("Prerendered");

  collector.framework("next", "Next.js", "meta", { version, modes });
}

interface RouterContexts {
  dataRouter: any;
  navigation: any;
  tanstackRouter: any;
}

function findRouterContexts(tree: ReactTree | null): RouterContexts {
  const found: RouterContexts = { dataRouter: null, navigation: null, tanstackRouter: null };
  for (const value of tree?.contextValues ?? []) {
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
}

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

function detectReactRouter(collector: Collector, contexts: RouterContexts) {
  const major: string | undefined = win.__reactRouterVersion;
  const frameworkContext = win.__reactRouterContext;
  const remixContext = win.__remixContext;

  if (remixContext) {
    collector.framework("remix", "Remix", "meta", {
      modes: [remixContext.isSpaMode ? "SPA mode" : "SSR"],
    });
  }

  if (!major && !frameworkContext && !contexts.dataRouter && !contexts.navigation) return;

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

  collector.framework("react-router", "React Router", frameworkContext ? "meta" : "router", {
    modes,
    version: major,
  });
}

function detectTanStack(collector: Collector, contexts: RouterContexts) {
  const router = contexts.tanstackRouter ?? win.__TSR_ROUTER__;
  const ssr = win.$_TSR ?? win.__TSR_SSR__;
  const start = win.__TSS_START_OPTIONS__;
  if (!router && !ssr && !start) return;

  const routeCount = router?.routesById ? Object.keys(router.routesById).length : null;
  const routes = routeCount ? `${routeCount} routes` : null;

  if (start || ssr) {
    collector.framework("tanstack-start", "TanStack Start", "meta", {
      modes: [ssr ? "SSR" : null, routes],
      confidence: start ? "certain" : "likely",
    });
  } else {
    collector.framework("tanstack-router", "TanStack Router", "router", { modes: [routes] });
  }
}

function detectGatsby(collector: Collector) {
  const gatsbyGenerator = meta("generator")?.match(/^Gatsby ([\d.]+)/);
  if (!win.___gatsby && !document.getElementById("___gatsby") && !gatsbyGenerator) return;
  collector.framework("gatsby", "Gatsby", "meta", { version: gatsbyGenerator?.[1] });
}

export function detectReactFrameworks(
  collector: Collector,
  tree: ReactTree | null,
  headers: Headers | null,
) {
  const contexts = findRouterContexts(tree);
  detectNext(collector, headers);
  detectReactRouter(collector, contexts);
  detectTanStack(collector, contexts);
  detectGatsby(collector);
}
