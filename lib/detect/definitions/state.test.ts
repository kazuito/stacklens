import { describe, expect, it } from "vitest";
import { runAll } from "@/test/context";
import { provider, renderTree } from "@/test/react-fiber";
import { graphicsDefinitions } from "./graphics";
import { stateDefinitions } from "./state";

const reduxContext = (state: Record<string, unknown>) => ({
  store: { getState: () => state, dispatch: () => {}, subscribe: () => {} },
  subscription: {},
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
