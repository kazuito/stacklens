import { afterEach, describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { provider, renderTree } from "@/test/react-fiber";
import { graphicsDefinitions } from "./graphics";
import { stateDefinitions } from "./state";

const reduxContext = (state: Record<string, unknown>) => ({
  store: { getState: () => state, dispatch: () => {}, subscribe: () => {} },
  subscription: {},
});

describe("nuqs", () => {
  const finding = () => runAll(stateDefinitions).libraries.get("nuqs");
  const patchHistory = (key: string, value: unknown) =>
    Object.defineProperty(history, key, { value, configurable: true });

  afterEach(() => {
    Reflect.deleteProperty(history, "nuqs");
    Reflect.deleteProperty(history, "__nuqs_patched");
  });

  it("reads the version nuqs 2 stores on history when it patches it", () => {
    patchHistory("nuqs", { version: "2.10.3", adapters: ["next/app"] });

    expect(finding()).toMatchObject({ confidence: "certain", version: "2.10.3" });
  });

  it("reads the version nuqs 1 stores on history", () => {
    patchHistory("__nuqs_patched", "1.20.0");

    expect(finding()).toMatchObject({ confidence: "certain", version: "1.20.0" });
  });

  it("ignores the placeholder version 2.3.0–2.8.1 shipped with", () => {
    patchHistory("nuqs", { version: "0.0.0-inject-version-here", adapters: ["react"] });

    expect(finding()).toMatchObject({ confidence: "certain" });
    expect(finding()?.version).toBeUndefined();
  });

  it("finds the global nuqs sets with debug logging on", () => {
    vi.stubGlobal("__NuqsAdapterContext", {});

    expect(finding()).toMatchObject({ confidence: "certain" });
  });

  it("finds an adapter that doesn't patch history by its context", () => {
    renderTree([
      provider({
        useAdapter: () => {},
        defaultOptions: undefined,
        processUrlSearchParams: undefined,
      }),
    ]);

    expect(finding()).toMatchObject({
      confidence: "certain",
      evidence: [{ kind: "check", label: "React context holding a nuqs adapter" }],
    });
  });

  it("treats the bare useAdapter context of nuqs 2.0–2.3 as likely", () => {
    renderTree([provider({ useAdapter: () => {} })]);

    expect(finding()?.confidence).toBe("likely");
  });

  it("ignores other contexts holding a useAdapter function", () => {
    renderTree([provider({ useAdapter: () => {}, adapter: {} })]);

    expect(finding()).toBeUndefined();
  });
});

describe("Redux", () => {
  it("reports a react-redux store in context", () => {
    renderTree([provider(reduxContext({ user: {}, cart: [] }))]);

    expect(runAll(stateDefinitions).has("redux")).toBe(true);
  });

  it("reports the store Recharts keeps for each chart as Recharts, not Redux", () => {
    renderTree([provider(reduxContext({ chartData: {}, cartesianAxis: {}, tooltip: {} }))]);

    const collector = runAll([...stateDefinitions, ...graphicsDefinitions]);

    expect(collector.has("redux")).toBe(false);
    expect(collector.libraries.get("recharts")?.evidence).toEqual([
      { kind: "check", label: "React context holding a Recharts chart store" },
    ]);
  });
});
