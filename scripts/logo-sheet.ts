import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { runnerImport } from "vite";

const PER_PAGE = 24;
const COLUMNS = 3;
const CARD_WIDTH = 400;
const CARD_HEIGHT = 112;
const GAP = 12;
const PADDING = 20;
const TITLE_HEIGHT = 44;

interface Entry {
  id: string;
  name: string;
  group: string;
  logo: { light: string; dark: string; invertOnDark: boolean } | null;
}

function findChrome(): string {
  const candidates = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  const found = candidates.find((path) => path && existsSync(path));
  if (!found) throw new Error("Chrome not found; set CHROME_PATH");
  return found;
}

function runChrome(chrome: string, args: string[]): string {
  const profile = mkdtempSync(join(tmpdir(), "logo-sheet-"));
  try {
    return execFileSync(
      chrome,
      [
        "--headless",
        "--disable-gpu",
        "--hide-scrollbars",
        "--no-first-run",
        "--virtual-time-budget=5000",
        `--user-data-dir=${profile}`,
        ...args,
      ],
      { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] },
    );
  } finally {
    rmSync(profile, { recursive: true, force: true });
  }
}

function sheetHtml(entries: Entry[]): string {
  const data = JSON.stringify(entries).replace(/</g, "\\u003c");
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>StackLens logos</title>
<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: ${PADDING}px;
  background: #d9d9d9;
  font: 12px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: #171717;
}
h1 { height: ${TITLE_HEIGHT - 12}px; margin: 0 0 12px; font-size: 15px; display: flex; align-items: center; gap: 12px; }
h1 small { font-weight: 400; color: #555; }
.grid { display: grid; grid-template-columns: repeat(${COLUMNS}, ${CARD_WIDTH}px); gap: ${GAP}px; }
.card { height: ${CARD_HEIGHT}px; border: 2px solid #bbb; border-radius: 8px; overflow: hidden; background: #fff; display: flex; flex-direction: column; }
.card.flagged { border-color: #e5484d; }
.head { display: flex; align-items: center; gap: 6px; height: 26px; padding: 0 8px; background: #f0f0f0; border-bottom: 1px solid #ccc; white-space: nowrap; overflow: hidden; }
.name { font-weight: 600; }
.id { color: #666; font-family: ui-monospace, Menlo, monospace; font-size: 11px; }
.tag { padding: 0 5px; border-radius: 4px; font-size: 10px; line-height: 16px; background: #ddd; color: #333; }
.tag.warn { background: #e5484d; color: #fff; }
.body { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.theme { min-width: 0; overflow: hidden; display: flex; align-items: center; gap: 10px; padding: 0 10px; background: var(--bg); color: var(--ink); }
.light { --bg: #ffffff; --tile: #fafafa; --muted-bg: #f2f2f2; --ink: #171717; --muted: #666666; --line: #ebebeb; }
.dark { --bg: #141312; --tile: #1b1a19; --muted-bg: #252422; --ink: #ededed; --muted: #a1a1a1; --line: #302e2c; }
.sizes { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.stage { display: flex; flex-direction: column; align-items: center; gap: 2px; flex: none; padding: 4px 6px 2px; border-radius: 10px; background: var(--tile); }
.tile { display: grid; place-items: center; width: 60px; height: 60px; border: 1px solid var(--line); border-radius: 16px; background: var(--bg); box-shadow: 0 2px 8px -2px rgb(0 0 0 / 0.1); }
.plate { display: inline-flex; align-items: center; gap: 8px; height: 26px; min-width: 0; padding: 0 10px; border: 1px solid var(--line); border-top: 0; border-radius: 0 0 8px 8px; background: var(--tile); font-size: 12px; font-weight: 500; white-space: nowrap; overflow: hidden; }
.plate .fallback, .logo { display: block; flex: none; }
.logo img { display: block; width: 100%; height: 100%; object-fit: contain; }
.invert img { filter: invert(1) hue-rotate(180deg); }
.fallback { display: grid; place-items: center; color: var(--muted); font-size: 11px; font-weight: 600; }
.chip { display: inline-flex; align-items: center; gap: 6px; height: 26px; min-width: 0; padding: 0 8px; border: 1px solid var(--line); border-radius: 999px; background: var(--bg); font-size: 12px; font-weight: 500; white-space: nowrap; overflow: hidden; }
.score { font-family: ui-monospace, Menlo, monospace; font-size: 10px; color: var(--muted); }
.score.low { color: #e5484d; font-weight: 700; }
</style>
</head>
<body>
<h1>StackLens logos <small id="summary"></small></h1>
<div class="grid" id="grid"></div>
<script id="report" type="application/json"></script>
<script>
const ENTRIES = ${data};
const PER_PAGE = ${PER_PAGE};
const BACKGROUNDS = { light: [255, 255, 255], dark: [20, 19, 18] };
const LOW_CONTRAST = 0.2;

const page = Number(new URLSearchParams(location.search).get("page")) || 0;
const shown = page ? ENTRIES.slice((page - 1) * PER_PAGE, page * PER_PAGE) : ENTRIES;
const pages = Math.ceil(ENTRIES.length / PER_PAGE);

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function logo(entry, theme, size) {
  if (!entry.logo) {
    const fallback = el("span", "logo fallback", entry.name.charAt(0));
    fallback.style.width = fallback.style.height = size + "px";
    return fallback;
  }
  const invert = theme === "dark" && entry.logo.invertOnDark;
  const wrap = el("span", invert ? "logo invert" : "logo");
  wrap.style.width = wrap.style.height = size + "px";
  const img = el("img");
  img.src = entry.logo[theme];
  wrap.append(img);
  return wrap;
}

function luminance([r, g, b]) {
  const channel = (v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

async function visibleShare(entry, theme) {
  const img = new Image();
  img.src = entry.logo[theme];
  await img.decode();
  if (!img.naturalWidth) return null;
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (theme === "dark" && entry.logo.invertOnDark) ctx.filter = "invert(1) hue-rotate(180deg)";
  const scale = Math.min(size / img.naturalWidth, size / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  const pixels = ctx.getImageData(0, 0, size, size).data;
  const bg = BACKGROUNDS[theme];
  const bgLum = luminance(bg);
  let ink = 0;
  let visible = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3] / 255;
    if (alpha < 0.5) continue;
    ink++;
    const mixed = [0, 1, 2].map((c) => pixels[i + c] * alpha + bg[c] * (1 - alpha));
    const lum = luminance(mixed);
    const ratio = (Math.max(lum, bgLum) + 0.05) / (Math.min(lum, bgLum) + 0.05);
    if (ratio >= 1.6) visible++;
  }
  return ink ? visible / ink : 0;
}

async function render() {
  const grid = document.getElementById("grid");
  const report = [];
  for (const entry of shown) {
    const card = el("div", "card");
    const head = el("div", "head");
    head.append(el("span", "name", entry.name), el("span", "id", entry.id), el("span", "tag", entry.group));
    const issues = [];
    if (!entry.logo) head.append(el("span", "tag", "no logo"));
    else {
      if (entry.logo.light === entry.logo.dark) head.append(el("span", "tag", "single variant"));
      if (entry.logo.invertOnDark) head.append(el("span", "tag", "invert on dark"));
    }
    const body = el("div", "body");
    for (const theme of ["light", "dark"]) {
      const side = el("div", "theme " + theme);
      const sizes = el("div", "sizes");
      const stage = el("span", "stage");
      const tile = el("span", "tile");
      tile.append(logo(entry, theme, 36));
      stage.append(tile);
      const plate = el("span", "plate");
      plate.append(logo(entry, theme, 14), el("span", null, entry.name));
      const chip = el("span", "chip");
      chip.append(logo(entry, theme, 14), el("span", null, entry.name));
      sizes.append(plate, chip);
      side.append(stage, sizes);
      if (entry.logo) {
        let share = null;
        try {
          share = await visibleShare(entry, theme);
        } catch {}
        const low = share == null || share < LOW_CONTRAST;
        if (share == null) issues.push(theme + ": failed to render");
        else if (low) issues.push(theme + ": low contrast");
        const label = share == null ? "broken" : Math.round(share * 100) + "%";
        stage.append(el("span", low ? "score low" : "score", label));
      }
      body.append(side);
    }
    for (const issue of issues) head.append(el("span", "tag warn", issue));
    if (issues.length) card.classList.add("flagged");
    card.append(head, body);
    grid.append(card);
    report.push({ id: entry.id, issues });
  }
  const flagged = report.filter((r) => r.issues.length).length;
  document.getElementById("summary").textContent =
    (page ? "page " + page + "/" + pages + " · " : "") +
    ENTRIES.length + " ids · " + ENTRIES.filter((e) => !e.logo).length + " without logo · " +
    flagged + " flagged here · % = share of logo pixels visible on the background";
  document.getElementById("report").textContent = JSON.stringify(report);
}

render();
</script>
</body>
</html>
`;
}

const globals = globalThis as Record<string, unknown>;
globals.window ??= globalThis;
const { definitions } = await import("../lib/detect/definitions/index");
const { module: logos } = await runnerImport<typeof import("../lib/logos")>("./lib/logos.ts", {
  configFile: false,
  logLevel: "error",
});
const { logoFor, logoIds } = logos;

const entries: Entry[] = definitions.map((definition) => ({
  id: definition.id,
  name: definition.name,
  group:
    "role" in definition
      ? "framework"
      : "tier" in definition
        ? definition.tier
        : definition.category,
  logo: logoFor(definition.id),
}));
const definitionIds = new Set(definitions.map((definition) => definition.id));
const orphanLogos = logoIds.filter((id) => !definitionIds.has(id));

const outDir = resolve(".output/logo-sheet");
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const htmlPath = join(outDir, "sheet.html");
writeFileSync(htmlPath, sheetHtml(entries));

const chrome = findChrome();
const pageCount = Math.ceil(entries.length / PER_PAGE);
const width = PADDING * 2 + COLUMNS * CARD_WIDTH + (COLUMNS - 1) * GAP;
const images: string[] = [];
for (let page = 1; page <= pageCount; page++) {
  const rows = Math.ceil(Math.min(PER_PAGE, entries.length - (page - 1) * PER_PAGE) / COLUMNS);
  const height = PADDING * 2 + TITLE_HEIGHT + rows * CARD_HEIGHT + (rows - 1) * GAP;
  const png = join(outDir, `page-${page}.png`);
  const url = `${pathToFileURL(htmlPath).href}?page=${page}`;
  runChrome(chrome, [`--window-size=${width},${height}`, `--screenshot=${png}`, url]);
  images.push(png);
}

const dom = runChrome(chrome, ["--dump-dom", pathToFileURL(htmlPath).href]);
const json = dom.match(/<script id="report" type="application\/json">([^<]*)<\/script>/)?.[1];
const report: { id: string; issues: string[] }[] = json ? JSON.parse(json) : [];

console.log(`Sheet: ${htmlPath}`);
for (const image of images) console.log(`Image: ${image}`);
console.log(`${entries.length} ids, ${entries.filter((entry) => !entry.logo).length} without logo`);
const withoutLogo = entries.filter((entry) => !entry.logo).map((entry) => entry.id);
if (withoutLogo.length) console.log(`No logo: ${withoutLogo.join(", ")}`);
if (orphanLogos.length) console.log(`Logo ids with no definition: ${orphanLogos.join(", ")}`);
if (!json) console.log("Could not read the contrast report from the sheet");
for (const { id, issues } of report) {
  if (issues.length) console.log(`Flagged ${id}: ${issues.join(", ")}`);
}
