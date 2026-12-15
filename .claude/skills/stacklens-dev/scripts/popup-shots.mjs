#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { runInNewContext } from "node:vm";
import { BUILD, browserSession, build, fail, ROOT, sleep } from "./shared.mjs";

const USAGE = `Screenshot the built popup in several states and tile the shots into one sheet.

node popup-shots.mjs [options] [shot...]

A shot is a list of steps joined with " > ". Without shots, only the initial popup is taken.
  default                                  the popup as it opens
  "hover:Tailwind CSS"                     hover a link or button by its text or aria-label
  "click:More"                             click it
  "hover:Tailwind CSS > click:Show 3 more" several steps in a row

--report <file>   Report JSON to show (default: the one in scripts/hero/stub.js)
--theme <name>    light, dark or both (default: both)
--out <dir>       where the PNGs go (default: .output/popup-shots)
--no-build        reuse the current .output/chrome-mv3
--query <params>  extra query string for popup.html, e.g. variant=b to switch a temporary design variant
--serve           keep serving the popup and print its URL instead of taking shots`;

const WIDTH = 360;
const MAX_HEIGHT = 600;
const SCALE = 2;
const HOVER_SETTLE_MS = 1000;
const LOGO_LOAD_MS = 500;
const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  allowNegative: true,
  options: {
    report: { type: "string" },
    theme: { type: "string", default: "both" },
    out: { type: "string", default: join(ROOT, ".output/popup-shots") },
    build: { type: "boolean", default: true },
    serve: { type: "boolean", default: false },
    query: { type: "string", default: "" },
    help: { type: "boolean", short: "h", default: false },
  },
});
if (options.help) {
  console.log(USAGE);
  process.exit();
}
if (!["light", "dark", "both"].includes(options.theme)) fail(`Unknown theme: ${options.theme}`);

const shots = (positionals.length ? positionals : ["default"]).map((name) => ({
  name,
  steps:
    name === "default"
      ? []
      : name.split(" > ").map((step) => {
          const [, action, target] = step.trim().match(/^(hover|click):(.+)$/) ?? [];
          if (!action) fail(`Bad step "${step}" in shot "${name}"\n\n${USAGE}`);
          return { action, target: target.trim() };
        }),
}));

async function heroReport() {
  const sandbox = { localStorage: { setItem() {} }, addEventListener() {} };
  runInNewContext(readFileSync(join(ROOT, "scripts/hero/stub.js"), "utf8"), sandbox);
  const [{ result }] = await sandbox.chrome.scripting.executeScript();
  return result;
}

const report = options.report
  ? JSON.parse(readFileSync(resolve(options.report), "utf8"))
  : await heroReport();

const stub = `
const report = ${JSON.stringify(report)};
localStorage.clear();
localStorage.setItem("theme", new URLSearchParams(location.search).get("theme") ?? "auto");
globalThis.chrome = {
  runtime: { id: "popup-shots", getManifest: () => ({ version: "0.0.0" }) },
  tabs: { query: async () => [{ id: 1, url: report.url, status: "complete" }], create: async () => {} },
  scripting: { executeScript: async () => [{ result: report }] },
  storage: { local: { get: async () => ({}), set: async () => {} } },
};`;

if (options.build) build();
if (!existsSync(join(BUILD, "popup.html"))) fail("No build found; run without --no-build");

const server = createServer((request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  if (pathname === "/stub.js") {
    response.writeHead(200, { "content-type": MIME[".js"] }).end(stub);
    return;
  }
  const path = join(BUILD, decodeURIComponent(pathname));
  if (!path.startsWith(BUILD + sep) || !extname(path) || !existsSync(path)) {
    response.writeHead(404).end();
    return;
  }
  const body = readFileSync(path);
  response.writeHead(200, { "content-type": MIME[extname(path)] ?? "application/octet-stream" });
  response.end(
    pathname === "/popup.html"
      ? body.toString().replace("<head>", '<head><script src="/stub.js"></script>')
      : body,
  );
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const popupUrl = (theme) =>
  `http://127.0.0.1:${server.address().port}/popup.html?theme=${theme}${options.query ? `&${options.query}` : ""}`;

if (options.serve) {
  console.log(popupUrl(options.theme === "both" ? "dark" : options.theme));
} else {
  await takeShots();
  server.close();
}

async function takeShots() {
  const browser = browserSession(`stacklens-popup-${process.pid}`);
  const out = resolve(options.out);
  mkdirSync(out, { recursive: true });
  const files = [];
  try {
    for (const { name, steps } of shots) {
      for (const theme of options.theme === "both" ? ["light", "dark"] : [options.theme]) {
        await openPopup(browser, theme);
        for (const step of steps) await perform(browser, step);
        const file = join(out, `${slug(name)}-${theme}.png`);
        await browser.run(["screenshot", file]);
        files.push(file);
      }
    }
  } catch (error) {
    process.exitCode = 1;
    console.error(error.message);
  } finally {
    await browser.close();
  }
  for (const file of files) console.log(file);
  if (files.length > 1) {
    const sheet = execFileSync("gridity", ["render", ...files, "--output", join(out, "sheet")]);
    console.log(`Sheet: ${sheet.toString().trim()}`);
  }
}

async function openPopup(browser, theme) {
  await browser.run(["set", "viewport", WIDTH, MAX_HEIGHT, SCALE]);
  await browser.run(["open", popupUrl(theme)]);
  await browser.run(["mouse", "move", 0, 0]);
  for (let attempt = 0; attempt < 50; attempt++) {
    const ready = await browser.evaluate(
      `!!document.querySelector("#root > *") && !document.querySelector(".animate-shimmer")`,
    );
    if (ready) {
      await sleep(LOGO_LOAD_MS);
      return fitViewport(browser);
    }
    await sleep(100);
  }
  throw new Error("The popup never finished loading; check the report JSON");
}

/** Chrome sizes the real popup to its content, which decides where hover cards have room to open */
async function fitViewport(browser) {
  const [content, current] = await browser.evaluate(
    `[Math.ceil(document.body.getBoundingClientRect().height), innerHeight]`,
  );
  const height = Math.min(content, MAX_HEIGHT);
  if (height !== current) await browser.run(["set", "viewport", WIDTH, height, SCALE]);
}

async function perform(browser, { action, target }) {
  const found = await browser.evaluate(`(${locate})(${JSON.stringify(target)})`);
  if (!found.point) {
    throw new Error(`No link or button matches "${target}". Found: ${found.names.join(" | ")}`);
  }
  await browser.run(["mouse", "move", ...found.point]);
  if (action === "click") {
    await browser.run(["mouse", "down"]);
    await browser.run(["mouse", "up"]);
  }
  await sleep(HOVER_SETTLE_MS);
  await fitViewport(browser);
}

function locate(target) {
  const wanted = target.toLowerCase();
  const items = [...document.querySelectorAll("a, button, [role^=menuitem]")]
    .filter((element) => element.checkVisibility())
    .map((element) => ({
      element,
      // biome-ignore lint/performance/useDomNodeTextContent: textContent joins "Tailwind CSS" and "4.x"
      names: [element.getAttribute("aria-label"), element.innerText]
        .filter(Boolean)
        .map((name) => name.replace(/\s+/g, " ").trim()),
    }));
  const matchers = [
    (name) => name === wanted,
    (name) => name.startsWith(wanted),
    (name) => name.includes(wanted),
  ];
  for (const matches of matchers) {
    const item = items.find(({ names }) => names.some((name) => matches(name.toLowerCase())));
    if (!item) continue;
    item.element.scrollIntoView({ block: "nearest" });
    const { x, y, width, height } = item.element.getBoundingClientRect();
    return { point: [Math.round(x + width / 2), Math.round(y + height / 2)] };
  }
  return { names: items.map(({ names }) => names[0]).filter(Boolean) };
}

function slug(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
