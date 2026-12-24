import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { provider, renderTree } from "@/test/react-fiber";
import { animationDefinitions } from "./animation";

const detectMotion = () => runAll(animationDefinitions).libraries.get("motion");

describe("Motion", () => {
  it("is found from a mounted component's context", () => {
    renderTree([provider({ visualElement: { latestValues: {} } })]);
    expect(detectMotion()).toMatchObject({ confidence: "certain" });
  });

  it("is still found after its last component unmounted", () => {
    vi.stubGlobal("MotionIsMounted", true);
    expect(detectMotion()).toMatchObject({
      confidence: "certain",
      evidence: [{ kind: "global", path: "MotionIsMounted" }],
    });
  });

  it("is not found from a context without a Motion visual element", () => {
    renderTree([provider({ visualElement: {} })]);
    expect(detectMotion()).toBeUndefined();
  });
});
