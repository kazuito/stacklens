import { describe, expect, it, vi } from "vitest";

/** theme.ts reads the color scheme query when it loads, so each test loads a fresh copy */
async function loadTheme({ prefersDark = false } = {}) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: prefersDark,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  vi.resetModules();
  return import("./theme");
}

describe("storedTheme", () => {
  it("defaults to auto", async () => {
    const { storedTheme } = await loadTheme();

    expect(storedTheme()).toBe("auto");
  });

  it("returns a saved theme", async () => {
    const { storedTheme } = await loadTheme();
    localStorage.setItem("theme", "dark");

    expect(storedTheme()).toBe("dark");
  });

  it("ignores an unknown saved value", async () => {
    const { storedTheme } = await loadTheme();
    localStorage.setItem("theme", "sepia");

    expect(storedTheme()).toBe("auto");
  });

  it("falls back to auto when storage is unavailable", async () => {
    const { storedTheme } = await loadTheme();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });

    expect(storedTheme()).toBe("auto");
  });
});

describe("applyTheme", () => {
  it.each([
    ["light", false, "light"],
    ["dark", false, "dark"],
    ["light", true, "light"],
    ["auto", false, "light"],
    ["auto", true, "dark"],
  ] as const)("applies %s with prefers-dark=%s as %s", async (theme, prefersDark, applied) => {
    const { applyTheme } = await loadTheme({ prefersDark });

    applyTheme(theme);

    expect(document.documentElement.dataset.theme).toBe(applied);
  });
});
