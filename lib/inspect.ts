import type { Report } from "./types";

export type InspectResult =
  | { status: "ok"; report: Report }
  | { status: "error"; message: string; restricted?: true };

const RETRY_DELAY_MS = 2400;
const activeTabs = () => browser.tabs.query({ active: true, currentWindow: true });
const empty = (report: Report) => !report.frameworks.length && !report.libraries.length;

function waitForRetry(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", done);
      resolve();
    };
    const timer = setTimeout(done, RETRY_DELAY_MS);
    signal?.addEventListener("abort", done, { once: true });
  });
}

function inject(tabId: number, documentId?: string) {
  return browser.scripting.executeScript({
    target: documentId ? { tabId, documentIds: [documentId] } : { tabId },
    world: "MAIN",
    files: ["/detector.js"],
  });
}

export async function inspectActiveTab(
  onInitial?: (result: InspectResult) => void,
  signal?: AbortSignal,
): Promise<InspectResult> {
  try {
    const [tab] = await activeTabs();
    if (!tab?.id) return { status: "error", message: "No active tab to inspect." };
    if (
      !tab.url ||
      !/^https?:/.test(tab.url) ||
      /^https:\/\/chromewebstore\.google\.com/.test(tab.url)
    ) {
      return {
        status: "error",
        restricted: true,
        message:
          "This page can't be inspected. Extensions can't access browser internal pages or the Chrome Web Store.",
      };
    }

    const [injection] = await inject(tab.id);
    const report = injection?.result as Report | undefined;
    if (!report) {
      return {
        status: "error",
        message: "The page returned no result. Reload the page and try again.",
      };
    }
    const initial = { status: "ok", report } as const;
    if (
      !onInitial ||
      signal?.aborted ||
      !(tab.status === "loading" || report.pageLoading || empty(report))
    ) {
      return initial;
    }
    onInitial(initial);
    if (signal?.aborted) return initial;
    await waitForRetry(signal);
    if (signal?.aborted) return initial;

    try {
      const [current] = await activeTabs();
      if (signal?.aborted || current?.id !== tab.id || current.url !== tab.url) return initial;

      const [retry] = await inject(tab.id, injection?.documentId);
      const updated = retry?.result as Report | undefined;
      if (!updated || updated.url !== report.url || (empty(updated) && !empty(report)))
        return initial;
      const servers = updated.servers.length ? updated.servers : report.servers;
      return { status: "ok", report: { ...updated, servers } };
    } catch {
      return initial;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { status: "error", message: `Couldn't inspect this page (${message})` };
  }
}
