import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

function Probe({ useIcon3d }: { useIcon3d: () => boolean }) {
  return useIcon3d() ? "on" : "off";
}

/** icon-3d.ts reads the saved choice when it loads, so each test loads a fresh copy */
async function renderIcon3d() {
  vi.resetModules();
  const { setIcon3d, useIcon3d } = await import("./icon-3d");
  const container = document.createElement("div");
  await act(async () => createRoot(container).render(createElement(Probe, { useIcon3d })));
  return { container, setIcon3d };
}

describe("useIcon3d", () => {
  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  });

  it("is off by default", async () => {
    const { container } = await renderIcon3d();

    expect(container.textContent).toBe("off");
  });

  it("updates components and remembers the choice", async () => {
    const { container, setIcon3d } = await renderIcon3d();

    await act(async () => setIcon3d(true));

    expect(container.textContent).toBe("on");
    expect((await renderIcon3d()).container.textContent).toBe("on");
  });

  it("still switches when storage is unavailable", async () => {
    const denied = () => {
      throw new DOMException("Access denied", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(denied);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(denied);
    const { container, setIcon3d } = await renderIcon3d();
    expect(container.textContent).toBe("off");

    await act(async () => setIcon3d(true));

    expect(container.textContent).toBe("on");
  });
});
