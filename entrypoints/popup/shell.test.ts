import { readFileSync } from "node:fs";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { App } from "./App";

function elements(html: string) {
  const root = document.createElement("div");
  root.innerHTML = `<div>${html}</div>`;
  return [...root.querySelectorAll("*")].map((element) => ({
    tag: element.localName,
    depth: depthIn(root, element),
    text: [...element.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent?.trim())
      .join(""),
    attributes: Object.fromEntries(
      [...element.attributes]
        .filter(({ name }) => name !== "id")
        .map(({ name, value }) => [name, value.replace(/;$/, "")]),
    ),
  }));
}

function depthIn(root: Element, element: Element) {
  let depth = 0;
  for (let node = element.parentElement; node && node !== root; node = node.parentElement) depth++;
  return depth;
}

it("ships the first render of the popup as static HTML", () => {
  const html = readFileSync("entrypoints/popup/index.html", "utf8");
  const container = document.createElement("div");
  const root = createRoot(container);
  flushSync(() => root.render(createElement(App)));
  const rendered = container.innerHTML;
  root.unmount();

  const page = new DOMParser().parseFromString(html, "text/html");
  const controls = page.querySelector("#root [inert]");
  expect(controls?.querySelectorAll("button")).toHaveLength(2);
  controls?.removeAttribute("inert");
  const shell = page.querySelector("#root")?.innerHTML ?? "";

  expect(elements(shell), `Expected markup: ${rendered}`).toEqual(elements(rendered));
});
