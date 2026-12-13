import type { PageIcon, PagePreview } from "../types";

const IMAGE_SELECTORS = [
  'meta[property="og:image"]',
  'meta[property="og:image:url"]',
  'meta[property="og:image:secure_url"]',
  'meta[name="og:image"]',
  'meta[name="twitter:image"]',
  'meta[property="twitter:image"]',
  'meta[name="twitter:image:src"]',
];
const MAX_DATA_URL = 20_000;
const MAX_TEXT = 200;
const ICONS_PER_KIND = 4;

function resolve(url: string | null | undefined, allowData = false) {
  const value = url?.trim();
  if (!value) return undefined;
  if (allowData && value.startsWith("data:image/")) {
    return value.length <= MAX_DATA_URL ? value : undefined;
  }
  try {
    const resolved = new URL(value, document.baseURI);
    return resolved.protocol === "https:" || resolved.protocol === "http:"
      ? resolved.href
      : undefined;
  } catch {
    return undefined;
  }
}

function shareImage() {
  for (const selector of IMAGE_SELECTORS) {
    const image = resolve(document.querySelector(selector)?.getAttribute("content"));
    if (image) return image;
  }
  return undefined;
}

function largestSide(link: HTMLLinkElement) {
  const sizes = link.getAttribute("sizes")?.toLowerCase() ?? "";
  if (
    sizes.includes("any") ||
    link.type === "image/svg+xml" ||
    /\.svg(?:$|[?#])/i.test(link.href)
  ) {
    return Number.POSITIVE_INFINITY;
  }
  return Math.max(0, ...[...sizes.matchAll(/(\d+)x\d+/g)].map((match) => Number(match[1])));
}

/** Icons for one color scheme keep it; icons for other media count only when the media matches now */
function iconScheme(link: HTMLLinkElement): PageIcon["scheme"] | false {
  const media = link.getAttribute("media");
  if (!media) return undefined;
  const scheme = media.match(/prefers-color-scheme:\s*(light|dark)/)?.[1];
  if (scheme === "light" || scheme === "dark") return scheme;
  try {
    return window.matchMedia(media).matches ? undefined : false;
  } catch {
    return undefined;
  }
}

function linkedIcons(rels: string[], kind: PageIcon["kind"]): PageIcon[] {
  const links = [...document.querySelectorAll<HTMLLinkElement>("link[rel][href]")].filter((link) =>
    rels.some((rel) => link.relList.contains(rel)),
  );
  return links
    .map((link) => ({ link, side: largestSide(link) }))
    .sort((a, b) => b.side - a.side)
    .flatMap(({ link }) => {
      const url = resolve(link.getAttribute("href"), true);
      const scheme = iconScheme(link);
      if (!url || scheme === false) return [];
      return [{ url, kind, ...(scheme && { scheme }) }];
    });
}

function withFallback(icons: PageIcon[], path: string, kind: PageIcon["kind"]): PageIcon[] {
  if (icons.length) return icons.slice(0, ICONS_PER_KIND);
  if (location.protocol !== "https:" && location.protocol !== "http:") return [];
  return [{ url: `${location.origin}${path}`, kind }];
}

function pageIcons(): PageIcon[] {
  const icons = [
    ...withFallback(
      linkedIcons(["apple-touch-icon", "apple-touch-icon-precomposed"], "touch"),
      "/apple-touch-icon.png",
      "touch",
    ),
    ...withFallback(linkedIcons(["icon"], "favicon"), "/favicon.ico", "favicon"),
  ];
  return icons.filter(
    (icon, index) => icons.findIndex((other) => other.url === icon.url) === index,
  );
}

function metaText(...selectors: string[]) {
  for (const selector of selectors) {
    const text = document
      .querySelector(selector)
      ?.getAttribute("content")
      ?.replace(/\s+/g, " ")
      .trim();
    if (text) return text.slice(0, MAX_TEXT);
  }
  return undefined;
}

export function readPreview(): PagePreview | undefined {
  const image = shareImage();
  if (!image) return undefined;
  const title =
    metaText('meta[property="og:title"]', 'meta[name="twitter:title"]') ||
    document.title.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
  const description = metaText(
    'meta[property="og:description"]',
    'meta[name="description"]',
    'meta[name="twitter:description"]',
  );
  return {
    image,
    icons: pageIcons(),
    ...(title && { title }),
    ...(description && { description }),
  };
}
