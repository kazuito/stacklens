import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

function Probe({ useLogo3d }: { useLogo3d: () => boolean }) {
  return useLogo3d() ? "on" : "off";
}

/** logo-3d.ts reads the saved choice when it loads, so each test loads a fresh copy */
async function renderLogo3d() {
  vi.resetModules();
  const { setLogo3d, useLogo3d } = await import("./logo-3d");
  const container = document.createElement("div");
  await act(async () => createRoot(container).render(createElement(Probe, { useLogo3d })));
  return { container, setLogo3d };
}

describe("useLogo3d", () => {
  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  });

  it("is off by default", async () => {
    const { container } = await renderLogo3d();

    expect(container.textContent).toBe("off");
  });

  it("updates components and remembers the choice", async () => {
    const { container, setLogo3d } = await renderLogo3d();

    await act(async () => setLogo3d(true));

    expect(container.textContent).toBe("on");
    expect((await renderLogo3d()).container.textContent).toBe("on");
  });

  it("still switches when storage is unavailable", async () => {
    const denied = () => {
      throw new DOMException("Access denied", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(denied);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(denied);
    const { container, setLogo3d } = await renderLogo3d();
    expect(container.textContent).toBe("off");

    await act(async () => setLogo3d(true));

    expect(container.textContent).toBe("on");
  });
});
