import { readFileSync } from "node:fs";
import { createElement } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { App } from "./App";

function elements(html: string) {
  const root = document.createElement("div");
  root.innerHTML = html;
  return [...root.querySelectorAll("*")].map((element) => ({
    tag: element.localName,
    depth: depthIn(root, element),
    text: element.children.length ? "" : element.textContent?.trim(),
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
  const page = readFileSync("entrypoints/popup/index.html", "utf8");
  const shell = page.match(/<div id="root">(.*)<\/div>\s*<script/s)?.[1] ?? "";
  const container = document.createElement("div");
  const root = createRoot(container);
  flushSync(() => root.render(createElement(App)));
  const rendered = container.innerHTML;
  root.unmount();

  expect(elements(shell), `Expected markup: ${rendered}`).toEqual(elements(rendered));
});
