import type {
  FrameworkRenderMode,
  Rendering,
  RenderingSignal,
  RenderingTiming,
  RenderingVerdict,
} from "../types";
import { meta, win } from "./page";
import { Stopwatch } from "./stopwatch";

type FrameworkSignal = Extract<RenderingSignal, { type: "framework" }>;

const FETCH_TIMEOUT_MS = 2500;
export const INITIAL_TEXT_THRESHOLD = 200;
export const MIN_VISIBLE_TEXT = 50;
export const SERVER_COVERAGE = 0.3;
const SERVER_MATCHED_TEXT = 1000;
const MIN_SUBSTRING_MATCH = 8;
const SEGMENT_LIMIT = 10000;
const NON_TEXT = "script, style, noscript, template, svg";
const STATIC_GENERATOR =
  /^(Hugo|Jekyll|Eleventy|VitePress|VuePress|Docusaurus|Hexo|Gatsby|MkDocs|Zola|Pelican|Zensical)\b/i;

const UNKNOWN: Rendering = { verdict: "unknown", signals: [] };

export interface InitialDocument {
  rendering: Rendering;
  headers: Headers | null;
}

const squash = (text: string) => text.replace(/\s+/g, "");

function decodeCodePoint(code: number): string {
  const valid = code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff);
  return valid ? String.fromCodePoint(code) : "\uFFFD";
}

function decodeEntities(text: string): string {
  return text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (_, entity: string) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith("#x")) return decodeCodePoint(Number.parseInt(lower.slice(2), 16));
    if (lower.startsWith("#")) return decodeCodePoint(Number(lower.slice(1)));
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }[lower] ?? "";
  });
}

function textSegments(root: Node, include: (parent: Element) => boolean): string[] {
  const segments: string[] = [];
  const included = new Map<Element, boolean>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node && segments.length < SEGMENT_LIMIT; ) {
    const parent = node.parentElement;
    const text = squash((node as Text).data);
    if (parent && text) {
      let keep = included.get(parent);
      if (keep === undefined) {
        keep = !parent.closest(NON_TEXT) && include(parent);
        included.set(parent, keep);
      }
      if (keep) segments.push(text);
    }
    node = walker.nextNode();
  }
  return segments;
}

function isShown(element: Element): boolean {
  return (
    typeof element.checkVisibility !== "function" ||
    element.checkVisibility({ visibilityProperty: true })
  );
}

function requiresTrustedTypes(headers: Headers): boolean {
  const policies = [
    headers.get("content-security-policy") ?? "",
    ...Array.from(
      document.querySelectorAll('meta[http-equiv="Content-Security-Policy" i]'),
      (tag) => tag.getAttribute("content"),
    ),
  ];
  return policies.some((policy) => policy?.includes("require-trusted-types-for"));
}

function regexSegments(html: string): string[] {
  const stripped = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi, "");
  const bodyStart = stripped.search(/<body[\s>]/i);
  return (bodyStart >= 0 ? stripped.slice(bodyStart) : stripped)
    .split(/<[^>]*>/)
    .map((text) => squash(decodeEntities(text)))
    .filter(Boolean)
    .slice(0, SEGMENT_LIMIT);
}

function initialSegments(html: string, headers: Headers): string[] {
  if (!requiresTrustedTypes(headers)) {
    try {
      const parsed = new DOMParser().parseFromString(html, "text/html");
      return textSegments(parsed.body, () => true);
    } catch {}
  }
  return regexSegments(html);
}

function compareText(initial: string[], live: string[]) {
  const known = new Set(initial);
  const joined = initial.join("");
  let matched = 0;
  let visible = 0;
  for (const segment of live) {
    visible += segment.length;
    if (known.has(segment) || (segment.length >= MIN_SUBSTRING_MATCH && joined.includes(segment))) {
      matched += segment.length;
    }
  }
  return { matched, visible, initialLength: joined.length };
}

function inlineAssignment(html: string, global: string): string | undefined {
  const start = html.search(new RegExp(`${global}\\s*=[^=]`));
  if (start < 0) return undefined;
  const end = html.indexOf("</script", start);
  return html.slice(start, end < 0 ? undefined : end);
}

function flag(source: string, key: string): boolean | undefined {
  const value = source.match(new RegExp(`\\b${key}"?\\s*:\\s*(true|false|!0|!1)`))?.[1];
  return value === undefined ? undefined : value === "true" || value === "!0";
}

function scriptContent(html: string, id: string): { tag: string; content: string } | undefined {
  const match = html.match(
    new RegExp(`(<script\\b[^>]*\\sid=["']?${id}["']?[^>]*>)([\\s\\S]*?)</script`, "i"),
  );
  return match ? { tag: match[1] ?? "", content: match[2] ?? "" } : undefined;
}

function frameworkSignal(
  framework: string,
  mode: FrameworkRenderMode,
  source: string,
  mayRevalidate = false,
): FrameworkSignal {
  return { type: "framework", framework, mode, source, ...(mayRevalidate && { mayRevalidate }) };
}

function nextSignal(html: string, headers: Headers): FrameworkSignal | undefined {
  const signal = (mode: FrameworkRenderMode, source: string, mayRevalidate = false) =>
    frameworkSignal("Next.js", mode, source, mayRevalidate);
  const prerendered = headers.get("x-nextjs-prerender")
    ? "x-nextjs-prerender"
    : headers.get("x-nextjs-cache") && "x-nextjs-cache";

  const nextData = scriptContent(html, "__NEXT_DATA__");
  if (nextData) {
    let data: Record<string, unknown> = {};
    try {
      data = JSON.parse(nextData.content);
    } catch {}
    if (data.nextExport) return signal("build", "output: export");
    if (data.gssp) return signal("request", "getServerSideProps");
    if (data.gsp) return signal("build", "getStaticProps", true);
    if (data.gip || data.appGip) return signal("request", "getInitialProps");
    if (data.autoExport) return signal("build", "automatic static optimization");
    return prerendered ? signal("build", prerendered, true) : signal("server", "__NEXT_DATA__");
  }
  if (html.includes("self.__next_f")) {
    if (prerendered) return signal("build", prerendered, true);
    if (/\bno-store\b/.test(headers.get("cache-control") ?? ""))
      return signal("request", "Cache-Control: no-store");
    return signal("server", "RSC payload", true);
  }
  return undefined;
}

function nuxtSignal(html: string): FrameworkSignal | undefined {
  const signal = (mode: FrameworkRenderMode, source: string, mayRevalidate = false) =>
    frameworkSignal("Nuxt", mode, source, mayRevalidate);
  const payload = scriptContent(html, "__NUXT_DATA__");
  const ssr = payload?.tag.match(/\sdata-ssr=["']?(true|false)/)?.[1];
  if (payload && ssr === "false") return signal("spa", "ssr: false");
  if (payload && ssr === "true") {
    return payload.content.includes('"prerenderedAt"')
      ? signal("build", "prerenderedAt")
      : signal("server", "data-ssr", true);
  }
  const legacy = inlineAssignment(html, "__NUXT__");
  const serverRendered = legacy ? flag(legacy, "serverRendered") : undefined;
  if (serverRendered === true) return signal("server", "serverRendered");
  if (serverRendered === false) return signal("spa", "serverRendered: false");
  return undefined;
}

function reactRouterSignal(html: string): FrameworkSignal | undefined {
  for (const [global, framework] of [
    ["__reactRouterContext", "React Router"],
    ["__remixContext", "Remix"],
  ] as const) {
    const context = inlineAssignment(html, global);
    if (!context) continue;
    const signal = (mode: FrameworkRenderMode, source: string): FrameworkSignal => ({
      type: "framework",
      framework,
      mode,
      source,
    });
    if (flag(context, "isSpaMode")) return signal("spa", "SPA mode");
    if (flag(context, "ssr") === false) return signal("build", "prerender");
    return signal("server", "ssr: true");
  }
  return undefined;
}

function svelteKitSignal(html: string): FrameworkSignal | undefined {
  const start = html.match(/kit\.start\(\s*app\s*,\s*element\s*([,)])/)?.[1];
  if (!start) return undefined;
  return start === ","
    ? frameworkSignal("SvelteKit", "server", "hydration data", true)
    : frameworkSignal("SvelteKit", "spa", "ssr = false");
}

function angularSignal(html: string): FrameworkSignal | undefined {
  const context = html.match(/\sng-server-context=["']?([\w|-]+)/)?.[1];
  if (!context) return undefined;
  const mode = context === "ssg" ? "build" : context === "ssr" ? "request" : "server";
  return {
    type: "framework",
    framework: "Angular",
    mode,
    source: `ng-server-context="${context}"`,
  };
}

function frameworkSignals(html: string, headers: Headers): FrameworkSignal[] {
  return [
    nextSignal(html, headers),
    nuxtSignal(html),
    reactRouterSignal(html),
    svelteKitSignal(html),
    angularSignal(html),
  ].filter((signal) => signal !== undefined);
}

function fragmentMarkerFramework(): string {
  if (win.__VUE__) return "Vue";
  if (win.__svelte) return "Svelte";
  return "Vue or Svelte";
}

const HYDRATION_MARKERS: [string | (() => string), (html: string) => boolean][] = [
  ["React", (html) => /<!--\/?\$[?!]?-->|\sdata-reactroot[\s=>]/.test(html)],
  [fragmentMarkerFramework, (html) => html.includes("<!--[-->") && html.includes("<!--]-->")],
  ["Vue", (html) => /\sdata-server-rendered=["']?true/.test(html)],
  ["Svelte", (html) => /\sdata-svelte-h=/.test(html)],
  ["Solid", (html) => /\sdata-hk=/.test(html)],
  ["Qwik", (html) => /\sq:container=/.test(html)],
  ["Angular", (html) => /\sngh=/.test(html)],
  ["Astro", (html) => /<astro-island\b[^>]*\sssr[\s=>]/.test(html)],
  ["Lit", (html) => html.includes("<!--lit-part")],
  ["Marko", (html) => html.includes("<!--M_")],
  ["Remix", (html) => /<!--\s*rmx:[hf]:/.test(html)],
];

function markerSignals(html: string): RenderingSignal[] {
  const frameworks = HYDRATION_MARKERS.filter(([, test]) => test(html)).map(([framework]) =>
    typeof framework === "function" ? framework() : framework,
  );
  return [...new Set(frameworks)].map((framework) => ({ type: "markers", framework }));
}

function staticGenerator(): string | undefined {
  const generator = meta("generator")?.trim();
  return generator && STATIC_GENERATOR.test(generator)
    ? generator.replace(/(?:\s+v?|-)(?:\d[\w.-]*|v\.TODO)$/, "")
    : undefined;
}

export function judgeRendering(html: string, headers: Headers): Rendering {
  const frameworks = frameworkSignals(html, headers);
  const markers = markerSignals(html);
  const live = document.body ? textSegments(document.body, isShown) : [];
  const { matched, visible, initialLength } = compareText(initialSegments(html, headers), live);
  const comparable = visible >= MIN_VISIBLE_TEXT;

  let verdict: RenderingVerdict;
  if (frameworks[0]) verdict = frameworks[0].mode === "spa" ? "client" : "server";
  else if (markers.length) verdict = "server";
  else if (comparable) {
    verdict =
      matched / visible >= SERVER_COVERAGE || matched >= SERVER_MATCHED_TEXT ? "server" : "client";
  } else verdict = initialLength >= INITIAL_TEXT_THRESHOLD ? "server" : "client";

  const generator = verdict === "server" ? staticGenerator() : undefined;
  const frameworkTiming = frameworks.find(({ mode }) => mode === "request" || mode === "build")
    ?.mode as RenderingTiming | undefined;
  const timing = verdict === "server" ? (frameworkTiming ?? (generator && "build")) : undefined;

  const signals: RenderingSignal[] = [
    ...frameworks,
    ...markers,
    comparable
      ? { type: "content", matched, visible }
      : { type: "initial-text", length: initialLength },
    ...(generator ? [{ type: "generator", name: generator } as const] : []),
  ];
  return { verdict, ...(timing && { timing }), signals };
}

export async function fetchInitialDocument(stopwatch = new Stopwatch()): Promise<InitialDocument> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let headers: Headers | null = null;
  try {
    const response = await stopwatch.wait("html-response", () =>
      fetch(location.href, {
        credentials: "include",
        cache: "force-cache",
        signal: controller.signal,
      }),
    );
    // Pages can patch fetch to return something that only resembles a Response
    headers = new Headers(response.headers);
    if (!response.ok || !headers.get("content-type")?.includes("html")) {
      return { headers, rendering: UNKNOWN };
    }
    const html = await stopwatch.wait("html-download", () => response.text());
    const documentHeaders = headers;
    const rendering = stopwatch.run("rendering", () => judgeRendering(html, documentHeaders));
    return { headers, rendering };
  } catch {
    return { headers, rendering: UNKNOWN };
  } finally {
    clearTimeout(timer);
  }
}
