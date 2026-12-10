import { describe, expect, it, vi } from "vitest";
import { runAll } from "@/test/context";
import { componentDefinitions } from "./components";

function detectMonaco() {
  return runAll(componentDefinitions).libraries.get("monaco");
}

describe("Monaco Editor", () => {
  it("is found from the global API before an editor mounts", () => {
    vi.stubGlobal("monaco", { editor: { create: vi.fn(), createModel: vi.fn() } });
    expect(detectMonaco()).toMatchObject({ confidence: "certain" });
  });

  it("is found from a mounted editor when it is bundled without a global", () => {
    document.body.innerHTML =
      '<div class="monaco-editor vs-dark" role="code"><div class="view-lines"></div></div>';
    expect(detectMonaco()).toMatchObject({ confidence: "certain" });
  });

  it("is only likely when just its worker setup is present", () => {
    vi.stubGlobal("MonacoEnvironment", { getWorker: vi.fn() });
    expect(detectMonaco()).toMatchObject({ confidence: "likely" });
  });

  it.each([
    ["https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min/vs/loader.js", "0.52.2"],
    ["https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.44.0/min/vs/loader.min.js", "0.44.0"],
    ["https://unpkg.com/monaco-editor@0.53.0-dev-20250901/min/vs/loader.js", "0.53.0-dev-20250901"],
  ])("reads the version from %s", (src, version) => {
    document.head.innerHTML = `<script src="${src}"></script>`;
    expect(detectMonaco()).toMatchObject({ confidence: "certain", version });
  });

  it("does not take the TypeScript playground's CDN path for a Monaco version", () => {
    vi.stubGlobal("monaco", { editor: { create: vi.fn(), createModel: vi.fn() } });
    document.head.innerHTML =
      '<script src="https://playgroundcdn.typescriptlang.org/cdn/6.0.3/monaco/min/vs/editor/editor.main.js"></script>';
    expect(detectMonaco()?.version).toBeUndefined();
  });

  it("ignores an unrelated monaco global, leftover containers and the React wrapper's version", () => {
    vi.stubGlobal("monaco", { city: "Monte Carlo" });
    document.body.innerHTML =
      '<div class="monaco-aria-container"></div><div class="monaco-editor rename-box"></div>';
    document.head.innerHTML =
      '<script src="https://cdn.jsdelivr.net/npm/@monaco-editor/loader@1.5.0/lib/umd/monaco-loader.min.js"></script>';
    expect(detectMonaco()).toBeUndefined();
  });
});
