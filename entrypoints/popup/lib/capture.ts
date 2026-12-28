const TRANSPARENT_PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

/** html-to-image copies computed styles onto an <svg> but not onto the shapes inside it */
function inlineSvgPaint(node: HTMLElement) {
  for (const shape of node.querySelectorAll<SVGElement>("svg *")) {
    const { fill, stroke } = getComputedStyle(shape);
    shape.style.fill = fill;
    shape.style.stroke = stroke;
  }
}

function copyCanvases(from: HTMLElement, to: HTMLElement) {
  const targets = to.querySelectorAll("canvas");
  for (const [index, source] of from.querySelectorAll("canvas").entries()) {
    if (source.width && source.height) {
      targets[index]?.getContext("2d")?.drawImage(source, 0, 0);
    }
  }
}

function expandedCopy(node: HTMLElement) {
  const copy = node.cloneNode(true) as HTMLElement;
  copyCanvases(node, copy);
  for (const panel of copy.querySelectorAll<HTMLElement>("[data-capture-expand]")) {
    panel.removeAttribute("hidden");
    panel.style.height = "auto";
  }
  for (const element of copy.querySelectorAll<HTMLElement>("[data-capture-plain]")) {
    element.style.textDecoration = "none";
  }
  for (const element of copy.querySelectorAll("[data-capture-exclude]")) element.remove();
  const frame = document.createElement("div");
  frame.style.cssText = `position: fixed; top: 0; left: -10000px; width: ${node.offsetWidth}px;`;
  frame.append(copy);
  document.body.append(frame);
  inlineSvgPaint(copy);
  return { copy, dispose: () => frame.remove() };
}

interface ImageOptions {
  backgroundColor?: string;
  pixelRatio?: number;
}

async function renderPng(node: HTMLElement, options: ImageOptions) {
  const { copy, dispose } = expandedCopy(node);
  try {
    const { toBlob } = await import("html-to-image");
    const blob = await toBlob(copy, {
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      // Without it, one share image or icon that CORS blocks makes the whole capture fail
      imagePlaceholder: TRANSPARENT_PIXEL,
      ...options,
    });
    if (!blob) throw new Error("Couldn't render the image.");
    return blob;
  } finally {
    dispose();
  }
}

export function copyImage(node: HTMLElement, options: ImageOptions = {}) {
  return navigator.clipboard.write([new ClipboardItem({ "image/png": renderPng(node, options) })]);
}

export function copyText(text: string) {
  return navigator.clipboard.writeText(text);
}
