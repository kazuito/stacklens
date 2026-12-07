import type { Report } from "./types";

export type InspectResult = { status: "ok"; report: Report } | { status: "error"; message: string };

export async function inspectActiveTab(): Promise<InspectResult> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return { status: "error", message: "No active tab to inspect." };
  if (
    !tab.url ||
    !/^https?:/.test(tab.url) ||
    /^https:\/\/chromewebstore\.google\.com/.test(tab.url)
  ) {
    return {
      status: "error",
      message:
        "This page can't be inspected. Extensions can't access browser internal pages or the Chrome Web Store.",
    };
  }

  try {
    const [injection] = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      world: "MAIN",
      files: ["/detector.js"],
    });
    const report = injection?.result as Report | undefined;
    if (!report) {
      return {
        status: "error",
        message: "The page returned no result. Reload the page and try again.",
      };
    }
    return { status: "ok", report };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { status: "error", message: `Couldn't inspect this page (${message})` };
  }
}
