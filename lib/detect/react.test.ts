// biome-ignore-all lint/suspicious/noExplicitAny: React fibers and DOM expandos are untyped by nature

import { describe, expect, it } from "vitest";
import { component, fiber, hostRoot, mountRoot, provider, renderTree } from "@/test/react-fiber";
import { snapshotPage } from "./page";
import { walkReact } from "./react";

const walk = () => walkReact(snapshotPage());

function NamedComponent() {}

describe("walkReact", () => {
  it("returns null on a page without React", () => {
    document.body.innerHTML = '<div id="root"><p>Hello</p></div>';

    expect(walk()).toBeNull();
  });

  it("finds a createRoot container", () => {
    const root = renderTree([]);

    expect(walk()?.roots).toEqual([root]);
  });

  it("walks the current tree when the container points to an earlier render", () => {
    const current = hostRoot([component({ displayName: "MountedIcon" })]);
    renderTree([component({ displayName: "RemovedIcon" })], { current });
    expect(walk()?.componentNames).toEqual(new Set(["MountedIcon"]));
  });

  it("finds a root mounted on the document", () => {
    const root = hostRoot();
    (document as any).__reactContainer$doc = root;
    try {
      expect(walk()?.roots).toEqual([root]);
    } finally {
      delete (document as any).__reactContainer$doc;
    }
  });

  it("finds a legacy ReactDOM.render root", () => {
    const root = hostRoot();
    const container = document.createElement("div");
    (container as any)._reactRootContainer = { _internalRoot: { current: root } };
    document.body.append(container);

    expect(walk()?.roots).toEqual([root]);
  });

  it("climbs from a fiber expando when no container is marked", () => {
    const leaf = fiber({});
    const root = hostRoot([component(() => null, {}, [leaf])]);
    const element = document.createElement("p");
    (element as any).__reactFiber$abc = leaf;
    document.body.append(element);

    expect(walk()?.roots).toEqual([root]);
  });

  it("lists every root once", () => {
    const shared = hostRoot();
    const first = document.createElement("div");
    const second = document.createElement("div");
    mountRoot(first, shared, "__reactContainer$a");
    mountRoot(first, shared, "__reactContainer$b");
    const other = mountRoot(second, hostRoot());
    document.body.append(first, second);

    expect(walk()?.roots).toEqual([shared, other]);
  });

  it("collects context provider values in tree order", () => {
    const store = { getState: () => ({}) };
    renderTree([provider("light", [provider(store)]), provider(undefined)]);

    expect(walk()?.contextValues).toEqual(["light", store, undefined]);
  });

  it("collects component names from displayName, forwardRef render and function name", () => {
    renderTree([
      component({ displayName: "ThemeProvider" }),
      component({ render: { displayName: "ForwardedButton" } }),
      component(NamedComponent),
      component({ displayName: "ab" }),
      fiber({ type: "section" }),
    ]);

    expect([...(walk()?.componentNames ?? [])].sort()).toEqual([
      "ForwardedButton",
      "NamedComponent",
      "ThemeProvider",
    ]);
  });

  it("records styling markers and composite prop names", () => {
    renderTree([
      component({ styledComponentId: "sc-abc" }, { $variant: "primary" }),
      component({ __emotion_styles: [] }, { css: {} }),
      fiber({ type: "div", memoizedProps: { className: "host-only" } }),
    ]);

    const tree = walk();

    expect([...(tree?.typeMarkers ?? [])].sort()).toEqual(["emotion", "styledComponentId"]);
    expect(tree?.propNames).toEqual(new Set(["$variant", "css"]));
  });

  it("stops at the fiber limit on a cyclic tree", () => {
    const looping = component({ displayName: "Loop" });
    looping.sibling = looping;
    renderTree([looping]);

    expect(walk()?.componentNames).toEqual(new Set(["Loop"]));
  });
});
