import { afterEach, describe, expect, it, type MockInstance, vi } from "vitest";
import type { Browser } from "wxt/browser";
import { fakeBrowser } from "wxt/testing/fake-browser";
import { report as buildReport, framework, server } from "@/test/report";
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
      restricted: true,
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

describe("initial inspection retry", () => {
  const withFinding = buildReport({ frameworks: [framework({ id: "react" })] });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([report, { ...withFinding, pageLoading: true }])(
    "publishes the first report immediately and retries the same document once",
    async (initial) => {
      vi.useFakeTimers();
      activeTab({});
      const execute = spyExecuteScript()
        .mockResolvedValueOnce([{ frameId: 0, documentId: "initial-document", result: initial }])
        .mockResolvedValueOnce([{ frameId: 0, result: withFinding }] as Injection[]);
      const publish = vi.fn();
      const pending = inspectActiveTab(publish);

      await vi.advanceTimersByTimeAsync(0);
      expect(publish).toHaveBeenCalledOnce();
      expect(publish).toHaveBeenCalledWith({ status: "ok", report: initial });
      expect(execute).toHaveBeenCalledTimes(1);

      await vi.runAllTimersAsync();
      await expect(pending).resolves.toEqual({ status: "ok", report: withFinding });
      expect(execute).toHaveBeenCalledTimes(2);
      expect(execute).toHaveBeenLastCalledWith(
        expect.objectContaining({
          target: { tabId: 7, documentIds: ["initial-document"] },
        }),
      );
    },
  );

  it("does not retry a completed page with findings", async () => {
    activeTab({ status: "complete" });
    const execute = injection(withFinding);
    const publish = vi.fn();

    await expect(inspectActiveTab(publish)).resolves.toEqual({ status: "ok", report: withFinding });
    expect(execute).toHaveBeenCalledOnce();
    expect(publish).not.toHaveBeenCalled();
  });

  it("does not run a retry after a manual rescan cancels it", async () => {
    vi.useFakeTimers();
    activeTab({});
    const execute = injection(report);
    const controller = new AbortController();
    const pending = inspectActiveTab(vi.fn(), controller.signal);

    await vi.advanceTimersByTimeAsync(0);
    controller.abort();
    await expect(pending).resolves.toEqual({ status: "ok", report });
    expect(execute).toHaveBeenCalledOnce();
  });

  it("does not rescan after navigation", async () => {
    vi.useFakeTimers();
    activeTab({}).mockResolvedValueOnce([{ id: 7, url: "https://example.com/old" } as Tab]);
    const execute = injection(report);
    const pending = inspectActiveTab(vi.fn());

    await vi.runAllTimersAsync();
    await expect(pending).resolves.toEqual({ status: "ok", report });
    expect(execute).toHaveBeenCalledOnce();
  });

  it("keeps the first report when the retry fails", async () => {
    vi.useFakeTimers();
    activeTab({ status: "loading" });
    spyExecuteScript()
      .mockResolvedValueOnce([{ frameId: 0, result: withFinding }] as Injection[])
      .mockRejectedValueOnce(new Error("Document was removed"));
    const pending = inspectActiveTab(vi.fn());

    await vi.runAllTimersAsync();
    await expect(pending).resolves.toEqual({ status: "ok", report: withFinding });
  });

  it("retries a report that only has servers and keeps them when the retry finds none", async () => {
    vi.useFakeTimers();
    activeTab({ status: "complete" });
    const servers = [server({ id: "vercel" })];
    const execute = spyExecuteScript()
      .mockResolvedValueOnce([{ frameId: 0, result: buildReport({ servers }) }] as Injection[])
      .mockResolvedValueOnce([{ frameId: 0, result: withFinding }] as Injection[]);
    const pending = inspectActiveTab(vi.fn());

    await vi.runAllTimersAsync();
    await expect(pending).resolves.toEqual({ status: "ok", report: { ...withFinding, servers } });
    expect(execute).toHaveBeenCalledTimes(2);
  });
});
