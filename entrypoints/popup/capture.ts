import { toBlob } from "html-to-image";

async function renderPng(node: HTMLElement) {
  const blob = await toBlob(node, {
    backgroundColor: getComputedStyle(document.body).backgroundColor,
    filter: (child) => !(child instanceof Element && child.hasAttribute("data-capture-exclude")),
  });
  if (!blob) throw new Error("Couldn't render the image.");
  return blob;
}

export function copyImage(node: HTMLElement) {
  return navigator.clipboard.write([new ClipboardItem({ "image/png": renderPng(node) })]);
}

export function copyText(text: string) {
  return navigator.clipboard.writeText(text);
}
