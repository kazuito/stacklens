import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const DIA_CHAT_EXTENSION = "cnmkapobonpnoikggfbonmdkknnglejo";

function stubBrands(...brands: string[]) {
  vi.stubGlobal("navigator", { userAgentData: { brands: brands.map((brand) => ({ brand })) } });
}

function stubMessaging(answer: () => Promise<unknown>) {
  return vi.spyOn(browser.runtime, "sendMessage").mockImplementation(answer as never);
}

const missing = () =>
  Promise.reject(new Error("Could not establish connection. Receiving end does not exist."));

async function detect() {
  const { detectBrowser } = await import("./browser");
  return (await detectBrowser()).name;
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("detectBrowser", () => {
  it.each([
    ["Google Chrome", "Chrome"],
    ["Microsoft Edge", "Edge"],
    ["Brave", "Brave"],
    ["Opera", "Opera"],
    ["Opera GX", "Opera GX"],
    ["Opera Air", "Opera Air"],
    ["Vivaldi", "Vivaldi"],
  ])("recognizes %s among the Chromium brands without messaging", async (brand, name) => {
    const sendMessage = stubMessaging(missing);
    stubBrands("Chromium", "Not.A/Brand", brand);
    expect(await detect()).toBe(name);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it.each([
    [["Google Chrome", "Chromium", "Not:A-Brand", "Vivaldi"]],
    [["Microsoft Edge", "Chromium", "Vivaldi", "Not=A?Brand"]],
    [["Vivaldi", "Not:A-Brand", "Chromium", "Google Chrome"]],
  ])("prefers Vivaldi over the brand it masks as in %j", async (brands) => {
    stubBrands(...brands);
    expect(await detect()).toBe("Vivaldi");
  });

  it("recognizes Dia by its built-in chat extension", async () => {
    const sendMessage = stubMessaging(() =>
      Promise.reject(
        new Error(
          "Could not establish connection. Receiving end uses different message serialization format.",
        ),
      ),
    );
    stubBrands("Chromium", "Not/A)Brand");
    expect(await detect()).toBe("Dia");
    expect(sendMessage).toHaveBeenCalledWith(DIA_CHAT_EXTENSION, {});
  });

  it.each([
    ["any other error", () => Promise.reject(new Error("Extension context invalidated."))],
    ["an answer", () => Promise.resolve("pong")],
    [
      "a synchronous throw",
      () => {
        throw new Error("runtime unavailable");
      },
    ],
  ])("falls back to Chromium on %s", async (_, answer) => {
    stubMessaging(answer as () => Promise<unknown>);
    stubBrands("Chromium", "Not/A)Brand");
    expect(await detect()).toBe("Chromium");
  });

  it("falls back to Chromium when the chat extension never answers", async () => {
    const { detectBrowser } = await import("./browser");
    stubMessaging(() => new Promise(() => {}));
    stubBrands("Chromium", "Not/A)Brand");
    vi.useFakeTimers();
    const detected = detectBrowser();
    await vi.runAllTimersAsync();
    expect((await detected).name).toBe("Chromium");
  });

  it("probes only once per popup", async () => {
    const { detectBrowser } = await import("./browser");
    const sendMessage = stubMessaging(missing);
    stubBrands("Chromium", "Not/A)Brand");
    await Promise.all([detectBrowser(), detectBrowser()]);
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });

  it("falls back to Chromium for unknown brands and missing client hints without messaging", async () => {
    const sendMessage = stubMessaging(missing);
    stubBrands("Chromium", "Some Fork");
    expect(await detect()).toBe("Chromium");
    vi.resetModules();
    vi.stubGlobal("navigator", {});
    expect(await detect()).toBe("Chromium");
    expect(sendMessage).not.toHaveBeenCalled();
  });
});
