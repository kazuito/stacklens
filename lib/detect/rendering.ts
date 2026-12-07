import type { Rendering } from "../types";

const FETCH_TIMEOUT_MS = 2500;
const SERVER_TEXT_THRESHOLD = 200;
const CONTAINER_SELECTORS = ["#__next", "#__nuxt", "#root", "#app", "#svelte", "main", "body"];

export interface InitialDocument {
  rendering: Rendering;
  headers: Headers | null;
}

function visibleTextLength(root: Element): number {
  const clone = root.cloneNode(true) as Element;
  for (const element of clone.querySelectorAll("script, style, noscript, template, svg")) {
    element.remove();
  }
  return (clone.textContent ?? "").replace(/\s+/g, "").length;
}

export async function fetchInitialDocument(): Promise<InitialDocument> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(location.href, {
      credentials: "include",
      cache: "force-cache",
      signal: controller.signal,
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("html")) {
      return {
        headers: response.headers,
        rendering: {
          verdict: "unknown",
          initialTextLength: null,
        },
      };
    }
    const html = await response.text();
    const parsed = new DOMParser().parseFromString(html, "text/html");
    let length = 0;
    for (const candidate of CONTAINER_SELECTORS) {
      const container = parsed.querySelector(candidate);
      const candidateLength = container ? visibleTextLength(container) : 0;
      length = Math.max(length, candidateLength);
    }
    return {
      headers: response.headers,
      rendering: {
        verdict: length >= SERVER_TEXT_THRESHOLD ? "server" : "client",
        initialTextLength: length,
      },
    };
  } catch {
    return {
      headers: null,
      rendering: {
        verdict: "unknown",
        initialTextLength: null,
      },
    };
  } finally {
    clearTimeout(timer);
  }
}
