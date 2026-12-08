import { describe, expect, it, type MockInstance, vi } from "vitest";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { report as buildReport } from "@/test/report";
import { inspectActiveTab } from "./inspect";

type Tab = Browser.tabs.Tab;
type Injection = Browser.scripting.InjectionResult;

/** `vi.spyOn` picks the callback overloads of these APIs, so the promise signatures are restated */
const spyQuery = () =>
  vi.spyOn(fakeBrowser.tabs, "query") as unknown as MockInstance<
    (queryInfo: Browser.tabs.QueryInfo) => Promise<Tab[]>
  >;
const spyExecuteScript = () =>
  vi.spyOn(fakeBrowser.scripting, "executeScript") as unknown as MockInstance<
    (injection: unknown) => Promise<Injection[]>
  >;

const report = buildReport();

function activeTab(tab: Partial<Tab> | undefined) {
  return spyQuery().mockResolvedValue(
    tab ? [{ id: 7, url: "https://example.com/", ...tab } as Tab] : [],
  );
}

function injection(result: unknown) {
  return spyExecuteScript().mockResolvedValue([{ frameId: 0, result } as Injection]);
}

describe("inspectActiveTab", () => {
  it("injects the detector into the active tab's main world", async () => {
    const query = activeTab({});
    const execute = injection(report);

    await expect(inspectActiveTab()).resolves.toEqual({ status: "ok", report });
    expect(query).toHaveBeenCalledWith({ active: true, currentWindow: true });
    expect(execute).toHaveBeenCalledWith({
      target: { tabId: 7 },
      world: "MAIN",
      files: ["/detector.js"],
    });
  });

  it.each([
    ["no tab", undefined],
    ["a tab without an id", { id: undefined }],
  ])("fails with %s", async (_, tab) => {
    activeTab(tab);

    await expect(inspectActiveTab()).resolves.toEqual({
      status: "error",
      message: "No active tab to inspect.",
    });
  });

  it.each([
    "chrome://extensions/",
    "file:///Users/me/index.html",
    "https://chromewebstore.google.com/detail/abc",
    undefined,
  ])("refuses to inject into %s", async (url) => {
    activeTab({ url });
    const execute = spyExecuteScript();

    const result = await inspectActiveTab();

    expect(result).toMatchObject({
      status: "error",
      message: expect.stringMatching(/can't be inspected/),
    });
    expect(execute).not.toHaveBeenCalled();
  });

  it("fails when the page returns no report", async () => {
    activeTab({});
    injection(undefined);

    await expect(inspectActiveTab()).resolves.toMatchObject({
      status: "error",
      message: expect.stringMatching(/returned no result/),
    });
  });

  it.each([
    [new Error("Frame with ID 0 was removed."), "Frame with ID 0 was removed."],
    ["Tab crashed", "Tab crashed"],
  ])("explains an injection failure (%s)", async (error, detail) => {
    activeTab({});
    spyExecuteScript().mockRejectedValue(error);

    await expect(inspectActiveTab()).resolves.toEqual({
      status: "error",
      message: `Couldn't inspect this page (${detail})`,
    });
  });
});
