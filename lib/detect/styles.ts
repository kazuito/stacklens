import { Stopwatch } from "./stopwatch";

const STYLESHEET_FETCH_LIMIT = 8;
const FETCH_TIMEOUT_MS = 1500;
const TAILWIND_HEADER = /tailwindcss v(\d+(?:\.\d+)*(?:-[\w.]+)?)/;
const BOOTSTRAP_HEADER = /\/\*[!*\s]*Bootstrap v(\d+\.\d+\.\d+(?:-[\w.]+)?)/;

export interface StyleSources {
  tailwindHeader: string | null;
  bootstrapHeader?: string;
  tailwindV4Rules: boolean;
}

async function fetchText(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, { cache: "force-cache", signal: controller.signal });
    return response.ok ? await response.text() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function scanRules(rules: CSSRuleList, found: { property: boolean; layers: boolean }) {
  for (const rule of rules) {
    if (rule instanceof CSSPropertyRule && rule.name.startsWith("--tw-")) found.property = true;
    if (rule instanceof CSSLayerStatementRule) {
      const names = rule.nameList;
      if (names.includes("theme") && names.includes("utilities")) found.layers = true;
    }
    if ("cssRules" in rule && (rule as CSSGroupingRule).cssRules) {
      scanRules((rule as CSSGroupingRule).cssRules, found);
    }
    if (found.property && found.layers) return;
  }
}

function scanStyleSheets() {
  const found = { property: false, layers: false };
  for (const sheet of document.styleSheets) {
    try {
      scanRules(sheet.cssRules, found);
    } catch {
      // Cross-origin stylesheets without CORS cannot be read through the CSSOM
    }
  }
  return found;
}

export async function readStyleSources(stopwatch = new Stopwatch()): Promise<StyleSources> {
  const found = stopwatch.run("css-rules", scanStyleSheets);

  const sources: StyleSources = {
    tailwindHeader: null,
    tailwindV4Rules: found.property || found.layers,
  };
  const readHeaders = (text: string) => {
    sources.tailwindHeader ??= text.match(TAILWIND_HEADER)?.[1] ?? null;
    if (!sources.bootstrapHeader) {
      const version = text.match(BOOTSTRAP_HEADER)?.[1];
      if (version) sources.bootstrapHeader = version;
    }
  };
  for (const style of document.querySelectorAll("style")) readHeaders(style.textContent ?? "");

  if (!sources.tailwindHeader || !sources.bootstrapHeader) {
    const hrefs = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')]
      .map((link) => link.href)
      .slice(0, STYLESHEET_FETCH_LIMIT);
    if (hrefs.length) {
      const texts = await stopwatch.wait("stylesheets", () => Promise.all(hrefs.map(fetchText)));
      for (const text of texts) if (text) readHeaders(text);
    }
  }

  return sources;
}
