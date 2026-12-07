const STYLESHEET_FETCH_LIMIT = 8;
const FETCH_TIMEOUT_MS = 1500;
const TAILWIND_HEADER = /tailwindcss v(\d+(?:\.\d+)*(?:-[\w.]+)?)/;

export interface StyleSources {
  tailwindHeader: string | null;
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

export async function readStyleSources(): Promise<StyleSources> {
  const found = { property: false, layers: false };
  for (const sheet of document.styleSheets) {
    try {
      scanRules(sheet.cssRules, found);
    } catch {
      // Cross-origin stylesheets without CORS cannot be read through the CSSOM
    }
  }

  const inline = [...document.querySelectorAll("style")].map((style) => style.textContent ?? "");
  let header = inline.map((text) => text.match(TAILWIND_HEADER)?.[1]).find(Boolean) ?? null;

  if (!header) {
    const hrefs = [...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href]')]
      .map((link) => link.href)
      .slice(0, STYLESHEET_FETCH_LIMIT);
    const texts = await Promise.all(hrefs.map(fetchText));
    header = texts.map((text) => text?.match(TAILWIND_HEADER)?.[1]).find(Boolean) ?? null;
  }

  return { tailwindHeader: header, tailwindV4Rules: found.property || found.layers };
}
