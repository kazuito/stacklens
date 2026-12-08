import { afterEach, beforeEach } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";

function clearAttributes(element: Element) {
  for (const name of element.getAttributeNames()) element.removeAttribute(name);
}

beforeEach(() => {
  fakeBrowser.reset();
});

afterEach(() => {
  document.head.replaceChildren();
  document.body.replaceChildren();
  clearAttributes(document.documentElement);
  clearAttributes(document.body);
  document.title = "";
  localStorage.clear();
});
